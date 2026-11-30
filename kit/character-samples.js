// CCN Casual Games Kit · the sample characters of the Humanoid Laboratory: CCN's own, made from kit/character-spec.js descriptions.
// Each is a starting point to be changed; "From scratch" is the plain figure with every value at its default.
// © Computational Classnotes · CC BY-NC-SA 4.0
import { blank, normalise } from './character-spec.js';

// The shells (the plain human figures) start from scratch; the dressed samples are made on the mannequin, whose clothes are painted.
const make = (o) => { const s = blank(); s.base = 'xbot'; for (const [k, v] of Object.entries(o)) s[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? { ...s[k], ...v } : v; return normalise(s); };

export const SAMPLES = [
  { id: 'shell-female', label: 'From scratch: the shell, female', spec: make({ base: 'shell-female', name: 'New character', hair: 'bald', colours: { skin: '#c98e66' } }) },
  { id: 'shell-male', label: 'From scratch: the shell, male', spec: make({ base: 'shell-male', name: 'New character', hair: 'bald', colours: { skin: '#c98e66' } }) },
  { id: 'peasant', label: 'The peasant (shell, female)', spec: make({ base: 'shell-female', name: 'Brigid the peasant', hair: 'bun', colours: { skin: '#c98e66', hair: '#7b4a1e' },
    wear: { body: 'peasant-1', arms: 'peasant-1', legs: 'peasant-1', feet: 'peasant-1', hood: 'none', shoulder: 'none' }, motion: 'idle' }) },
  { id: 'ranger', label: 'The ranger (shell, male)', spec: make({ base: 'shell-male', name: 'Cian the ranger', colours: { skin: '#a0673f' },
    wear: { body: 'ranger-1', arms: 'ranger-1', legs: 'ranger-1', feet: 'ranger-1', hood: 'ranger-1', shoulder: 'ranger-1' }, motion: 'walk' }) },
  { id: 'scratch', label: 'From scratch: the mannequin', spec: make({ name: 'New character', colours: { top: '#ffffff', bottom: '#5b6672', shoes: '#17202b', hair: '#3a2414' } }) },
  { id: 'pip', label: 'Mr Pip, the clown', spec: make({
    name: 'Mr Bartholomew Pip', body: { head: 1.08, belly: 1.15 },
    colours: { skin: '#f2c2a0', top: '#0b3dff', top2: '#ffe600', bottom: '#ff0a2a', bottom2: '#ffffff', shoes: '#e0001b', hair: '#ff8a00', hat: '#111111', gloves: '#ffffff', neckwear: '#ff0a2a' },
    top: { pattern: 'harlequin' }, bottom: { pattern: 'dots' }, shoes: 'clown', gloves: true,
    face: { makeup: 'clown', nose: 'clown', mouth: 'grin', eyeSize: 1.3 }, hair: 'curls', hat: 'top', neckwear: 'ruff' }) },
  { id: 'clerk', label: 'The clerk', spec: make({
    name: 'Clerk Ó Riada', body: { build: 0.95 },
    colours: { skin: '#e8b48f', top: '#ffffff', bottom: '#1b2a4a', shoes: '#3a2414', hair: '#17120e', neckwear: '#ff0a2a', glasses: '#17202b', belt: '#3a2414' },
    top: { belt: true }, glasses: 'square', neckwear: 'tie', hair: 'short', face: { mouth: 'neutral' } }) },
  { id: 'chef', label: 'The chef', spec: make({
    name: 'Chef Amara', body: { belly: 1.3, build: 1.15 },
    colours: { skin: '#7a4a2a', top: '#ffffff', top2: '#17202b', bottom: '#17202b', bottom2: '#ffffff', shoes: '#17202b', hat: '#ffffff', neckwear: '#ff0a2a' },
    bottom: { pattern: 'check' }, hat: 'chef', neckwear: 'scarf', hair: 'short', face: { mouth: 'grin' } }) },
  { id: 'scientist', label: 'The scientist', spec: make({
    name: 'Dr Hana Sato', body: { height: 0.94, shoulders: 0.92 },
    colours: { skin: '#f6d3b8', top: '#ffffff', bottom: '#7a2cff', shoes: '#17202b', hair: '#17120e', glasses: '#1f6bff' },
    top: { length: 'coat' }, hair: 'bun', glasses: 'round', face: { makeup: 'blush' } }) },
  { id: 'firefighter', label: 'The firefighter', spec: make({
    name: 'Firefighter Dunne', body: { build: 1.2, shoulders: 1.12, armGirth: 1.15 },
    colours: { skin: '#c98e66', top: '#ffc400', top2: '#c0c8d0', bottom: '#ffc400', bottom2: '#c0c8d0', shoes: '#17202b', hat: '#ff0a2a', back: '#c0c8d0', gloves: '#17202b' },
    top: { pattern: 'stripes' }, shoes: 'boots', gloves: true, hat: 'helmet', back: 'tank', hair: 'short' }) },
  { id: 'athlete', label: 'The runner', spec: make({
    name: 'Runner Kofi', body: { legs: 1.1, build: 0.9, height: 1.04 },
    colours: { skin: '#4f2f1c', top: '#00c853', top2: '#ffffff', bottom: '#17202b', shoes: '#ff7a00', hair: '#17120e' },
    top: { sleeves: 'none', pattern: 'stripes' }, bottom: { style: 'shorts' }, shoes: 'trainers', hair: 'afro', motion: 'run' }) },
  { id: 'explorer', label: 'The explorer', spec: make({
    name: 'Explorer Rosa', body: { height: 0.97 },
    colours: { skin: '#c98e66', top: '#c9a46a', bottom: '#5c4a2e', shoes: '#3a2414', hair: '#7b4a1e', back: '#00b8a3', neckwear: '#ff0a2a', belt: '#3a2414' },
    top: { sleeves: 'short', belt: true }, bottom: { style: 'shorts' }, shoes: 'boots', hair: 'ponytail', back: 'backpack', neckwear: 'scarf', glasses: 'none', motion: 'walk' }) },
  { id: 'punk', label: 'The punk guitarist', spec: make({
    name: 'Sid Static', body: { build: 0.88, legs: 1.05 },
    colours: { skin: '#f6d3b8', top: '#17202b', top2: '#ff0a2a', bottom: '#ff0a2a', bottom2: '#17202b', shoes: '#17202b', hair: '#ff2e7a', glasses: '#17202b' },
    top: { pattern: 'stripes', sleeves: 'none' }, bottom: { pattern: 'check' }, shoes: 'boots', hair: 'mohawk', glasses: 'shades', face: { mouth: 'open' } }) },
  { id: 'monarch', label: 'The monarch', spec: make({
    name: 'Queen Orla', body: { height: 1.02 },
    colours: { skin: '#e8b48f', top: '#7a2cff', top2: '#ffc400', bottom: '#7a2cff', shoes: '#ffc400', hair: '#d8a24a', hat: '#ffc400', back: '#ff0a2a', neckwear: '#ffffff' },
    top: { length: 'coat', pattern: 'dots' }, bottom: { style: 'skirt' }, hair: 'long', hat: 'crown', back: 'cape', neckwear: 'ruff', face: { makeup: 'blush' } }) },
];
