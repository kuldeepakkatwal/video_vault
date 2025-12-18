# kkreate UI Design System

A **Neo-Brutalist** design system inspired by MotherDuck. Use this guide to replicate the kkreate aesthetic in other projects.

---

## Design Philosophy

> **Neo-Brutalism**: Bold, playful, unapologetically visible UI with hard shadows, thick borders, and bright accent colors.

**Core Principles:**
- Black borders on everything (`border-2 border-black`)
- Hard offset shadows (`shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]`)
- Interactive "push" effects on hover
- Yellow (#FACC15) as primary accent
- White backgrounds with black text

---

## Color Palette

```css
:root {
  /* Core */
  --background: #ffffff;
  --foreground: #000000;
  
  /* Primary - Yellow Accent */
  --primary: #FACC15;           /* Yellow-400 */
  --primary-foreground: #000000;
  
  /* Secondary */
  --secondary: #f5f5f5;
  --muted: #f5f5f5;
  --muted-foreground: #737373;
  
  /* Destructive */
  --destructive: #ef4444;       /* Red-500 */
  
  /* Borders - Always Black */
  --border: #000000;
  --ring: #FACC15;
}
```

---

## Shadow System

```css
/* Utility classes */
.neo-shadow     { box-shadow: 4px 4px 0px 0px #000000; }   /* Standard */
.neo-shadow-sm  { box-shadow: 2px 2px 0px 0px #000000; }   /* Small */
.neo-shadow-lg  { box-shadow: 6px 6px 0px 0px #000000; }   /* Large */
.neo-shadow-yellow { box-shadow: 4px 4px 0px 0px #FACC15; } /* Accent */

/* Tailwind inline */
shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]
shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]
shadow-[3px_3px_0px_0px_rgba(250,204,21,1)]  /* Yellow highlight */
```

---

## Interactive Effects

### Push-down on Hover
```tsx
// Button moves down-right on hover, shadow disappears
className="shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none"

// Smaller push for subtle interactions
className="shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5"
```

---

## Button Component

```tsx
// Base styles (apply to all buttons)
"inline-flex items-center justify-center rounded-xl text-sm font-bold border-2 border-black"

// Variants:
// Default (Yellow)
"bg-yellow-400 text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none"

// Outline (White)
"bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-50 hover:translate-x-1 hover:translate-y-1 hover:shadow-none"

// Ghost (Minimal)
"border-transparent hover:bg-yellow-100 hover:border-black"

// Destructive (Red)
"bg-red-500 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none"

// Sizes:
size="sm"       // h-8 px-3 rounded-lg
size="default"  // h-10 px-5
size="lg"       // h-12 px-8 rounded-xl text-base
size="icon"     // size-10
```

---

## Card / Container Patterns

### Standard Card
```tsx
<div className="bg-white rounded-xl p-5 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
  {/* content */}
</div>
```

### Interactive Card (Clickable)
```tsx
<div className="bg-white border-2 border-black rounded-xl p-4 
  shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] 
  hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 
  transition-all cursor-pointer">
  {/* content */}
</div>
```

### Selected/Active State
```tsx
// Yellow highlight when selected
"border-yellow-400 shadow-[3px_3px_0px_0px_rgba(250,204,21,1)] scale-95"
```

---

## Badge / Tag Component

```tsx
// Standard (Yellow)
<span className="text-xs font-bold text-black bg-yellow-400 px-3 py-1.5 rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
  Label
</span>

// Small inline badge
<span className="text-xs bg-yellow-400 text-black px-2 py-0.5 rounded-md border border-black font-bold">
  Tag
</span>

// Muted badge
<span className="text-xs bg-gray-100 px-2 py-1 rounded border border-black">
  Info
</span>
```

---

## Status Indicators

```tsx
// Processing (Yellow + Pulse)
<div className="w-3 h-3 bg-yellow-400 border-2 border-black rounded-full animate-pulse" />

// Pending (Gray)
<div className="w-3 h-3 bg-gray-200 border-2 border-black rounded-full" />

// Completed (Green)
<div className="w-3 h-3 bg-green-400 border-2 border-black rounded-full" />

// Operational badge
<span className="text-xs font-bold text-black bg-yellow-400 px-3 py-1.5 rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
  ● Operational
</span>
```

---

## Image Thumbnail Grid

```tsx
<div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
  <div className="aspect-square bg-white rounded-xl overflow-hidden border-2 border-black 
    shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] 
    hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 
    cursor-pointer transition-all">
    <img src="..." className="w-full h-full object-cover" />
  </div>
</div>
```

---

## Sidebar Layout

```tsx
<div className="w-64 h-screen bg-white border-r-2 border-black flex flex-col p-4">
  {/* Logo */}
  <div className="flex items-center gap-2 mb-8 px-2">
    <div className="w-10 h-10 bg-yellow-400 rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center">
      <span className="font-black text-black text-lg">K</span>
    </div>
    <h1 className="text-xl font-black text-black tracking-tight">AppName</h1>
  </div>
  
  {/* Navigation */}
  <div className="flex flex-col gap-1">
    <h3 className="text-xs font-bold text-gray-500 px-2 mb-2 uppercase tracking-wider">Section</h3>
    <Button variant="default" className="justify-start">
      <Icon className="mr-2 h-4 w-4" /> Label
    </Button>
  </div>
</div>
```

---

## Header

```tsx
<header className="h-16 border-b-2 border-black flex items-center justify-between px-8 bg-white">
  <div>{/* Left content */}</div>
  <div className="flex items-center gap-4">
    {/* Right content - status badges etc */}
  </div>
</header>
```

---

## Form Inputs

### Textarea
```tsx
<div className="bg-white rounded-xl p-5 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
  <textarea 
    className="w-full bg-transparent text-lg text-black placeholder:text-gray-400 resize-none outline-none min-h-[100px] font-medium"
    placeholder="Enter text..."
  />
  <div className="flex justify-between items-center mt-4 pt-4 border-t-2 border-black/20">
    {/* Actions */}
  </div>
</div>
```

---

## Loading Spinner

```tsx
<div className="flex flex-col items-center justify-center gap-4">
  <div className="w-16 h-16 border-4 border-[#27272a] border-t-green-500 rounded-full animate-spin"></div>
  <p className="text-gray-500 animate-pulse font-medium">Loading...</p>
</div>
```

---

## Modal / Fullscreen Overlay

```tsx
<div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4">
  <Button variant="outline" size="icon" className="absolute top-4 right-4 bg-white border-2 border-black">
    <X className="h-5 w-5" />
  </Button>
  {/* Content */}
  <p className="absolute bottom-4 text-white/50 text-sm">Click anywhere to close</p>
</div>
```

---

## Typography

```tsx
// Headings
<h1 className="text-xl font-black text-black tracking-tight">Title</h1>
<h2 className="text-sm font-bold text-black uppercase tracking-wider">Section</h2>
<h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Label</h3>

// Body
<p className="text-sm text-gray-700 leading-relaxed">Body text</p>
<span className="text-xs font-bold uppercase">Status</span>
```

---

## Key Dependencies

```json
{
  "dependencies": {
    "@radix-ui/react-slot": "^1.x",
    "@radix-ui/react-select": "^2.x",
    "class-variance-authority": "^0.7.x",
    "tailwindcss": "^4.x",
    "lucide-react": "^0.x"
  }
}
```

---

## Quick Reference

| Element | Key Classes |
|---------|-------------|
| Border | `border-2 border-black` |
| Shadow | `shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]` |
| Hover Push | `hover:translate-x-1 hover:translate-y-1 hover:shadow-none` |
| Primary Color | `bg-yellow-400` |
| Rounded | `rounded-xl` (cards), `rounded-lg` (small) |
| Font Weight | `font-bold`, `font-black` |
