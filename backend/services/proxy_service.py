"""
Proxy service for rotating free proxies.
Fetches proxies from multiple free APIs and provides rotation capabilities.
"""
import asyncio
import aiohttp
import random
import time
from typing import List, Optional, Dict
from dataclasses import dataclass
from datetime import datetime, timedelta


@dataclass
class Proxy:
    """Represents a proxy server."""
    ip: str
    port: int
    protocol: str  # http, https, socks4, socks5
    country: str = ""
    last_checked: Optional[datetime] = None
    is_working: bool = True
    
    @property
    def url(self) -> str:
        """Get proxy URL for requests."""
        return f"{self.protocol}://{self.ip}:{self.port}"
    
    def to_dict(self) -> Dict[str, str]:
        """Get proxy dict for requests library."""
        return {
            "http": self.url,
            "https": self.url,
        }


class ProxyService:
    """
    Service for fetching and rotating free proxies.
    Uses multiple free proxy APIs for better coverage.
    """
    
    # Free proxy API endpoints
    PROXY_APIS = [
        # ProxyScrape - very reliable, updated every 5 min
        {
            "name": "ProxyScrape",
            "url": "https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=all&ssl=all&anonymity=all",
            "parser": "text_lines",
        },
        # Geonode - large list, JSON format
        {
            "name": "Geonode",
            "url": "https://proxylist.geonode.com/api/proxy-list?limit=100&page=1&sort_by=lastChecked&sort_type=desc&protocols=http%2Chttps",
            "parser": "geonode_json",
        },
    ]
    
    def __init__(self):
        self.proxies: List[Proxy] = []
        self.current_index = 0
        self.last_refresh = None
        self.refresh_interval = timedelta(minutes=10)
        self._lock = asyncio.Lock()
        self.failed_proxies: set = set()  # Track failed proxies
    
    async def refresh_proxies(self) -> int:
        """
        Fetch fresh proxies from all APIs.
        Returns the number of proxies fetched.
        """
        async with self._lock:
            all_proxies = []
            
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=30)) as session:
                for api in self.PROXY_APIS:
                    try:
                        proxies = await self._fetch_from_api(session, api)
                        all_proxies.extend(proxies)
                        print(f"[ProxyService] Fetched {len(proxies)} proxies from {api['name']}")
                    except Exception as e:
                        print(f"[ProxyService] Failed to fetch from {api['name']}: {e}")
            
            # Remove duplicates and shuffle
            seen = set()
            unique_proxies = []
            for proxy in all_proxies:
                key = f"{proxy.ip}:{proxy.port}"
                if key not in seen and key not in self.failed_proxies:
                    seen.add(key)
                    unique_proxies.append(proxy)
            
            random.shuffle(unique_proxies)
            self.proxies = unique_proxies
            self.current_index = 0
            self.last_refresh = datetime.now()
            
            print(f"[ProxyService] Total unique proxies: {len(self.proxies)}")
            return len(self.proxies)
    
    async def _fetch_from_api(self, session: aiohttp.ClientSession, api: dict) -> List[Proxy]:
        """Fetch proxies from a single API."""
        async with session.get(api["url"]) as response:
            if response.status != 200:
                return []
            
            if api["parser"] == "text_lines":
                # Format: IP:PORT per line
                text = await response.text()
                proxies = []
                for line in text.strip().split("\n"):
                    line = line.strip()
                    if ":" in line:
                        try:
                            ip, port = line.split(":")
                            proxies.append(Proxy(
                                ip=ip.strip(),
                                port=int(port.strip()),
                                protocol="http",
                            ))
                        except:
                            pass
                return proxies
            
            elif api["parser"] == "geonode_json":
                # Geonode JSON format
                data = await response.json()
                proxies = []
                for item in data.get("data", []):
                    try:
                        protocols = item.get("protocols", ["http"])
                        protocol = protocols[0] if protocols else "http"
                        proxies.append(Proxy(
                            ip=item["ip"],
                            port=int(item["port"]),
                            protocol=protocol,
                            country=item.get("country", ""),
                        ))
                    except:
                        pass
                return proxies
            
            return []
    
    async def get_proxy(self) -> Optional[Proxy]:
        """
        Get the next working proxy.
        Refreshes the list if stale or empty.
        """
        # Refresh if needed
        if (not self.proxies or 
            not self.last_refresh or 
            datetime.now() - self.last_refresh > self.refresh_interval):
            await self.refresh_proxies()
        
        if not self.proxies:
            return None
        
        # Get next proxy
        async with self._lock:
            if self.current_index >= len(self.proxies):
                self.current_index = 0
            
            proxy = self.proxies[self.current_index]
            self.current_index += 1
            return proxy
    
    async def mark_failed(self, proxy: Proxy):
        """Mark a proxy as failed so it won't be used again."""
        key = f"{proxy.ip}:{proxy.port}"
        self.failed_proxies.add(key)
        
        # Remove from current list
        async with self._lock:
            self.proxies = [p for p in self.proxies if f"{p.ip}:{p.port}" != key]
    
    async def test_proxy(self, proxy: Proxy, timeout: int = 5) -> bool:
        """Test if a proxy is working."""
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=timeout)) as session:
                async with session.get(
                    "http://httpbin.org/ip",
                    proxy=proxy.url,
                ) as response:
                    return response.status == 200
        except:
            return False
    
    def get_status(self) -> dict:
        """Get current proxy service status."""
        return {
            "total_proxies": len(self.proxies),
            "current_index": self.current_index,
            "failed_count": len(self.failed_proxies),
            "last_refresh": self.last_refresh.isoformat() if self.last_refresh else None,
        }


# Singleton instance
proxy_service = ProxyService()
