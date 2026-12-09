import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{js,ts,jsx,tsx}'], theme: { extend: { colors: { ink:'#080B14', panel:'#111827', line:'#253047', muted:'#94A3B8', blue:'#6D93FF', violet:'#9878F8' }, boxShadow:{ glow:'0 0 40px rgba(109,147,255,.12)' } } }, plugins: [] };
export default config;
