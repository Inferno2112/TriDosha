import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardPlus,
  Utensils,
  BookOpen,
  FolderHeart,
  History,
  Settings,
  Leaf,
  Menu,
  X,
} from 'lucide-react';
import Brand from './Brand';
const links = [
  ['dashboard', 'Overview', LayoutDashboard],
  ['assessment', 'Health check-in', ClipboardPlus],
  ['meals', 'Meal planner', Utensils],
  ['history', 'Health history', History],
  ['reports', 'My reports', FolderHeart],
  ['prakriti', 'Prakriti quiz', Leaf],
  ['chat', 'Ask Charaka', BookOpen],
  ['settings', 'Settings', Settings],
];
export function Sidebar() {
  const [open, setOpen] = useState(false);
  return (
    <aside className="sticky top-0 z-30 border-b border-[#dae3d8] bg-[#fffef9] px-5 py-3 lg:fixed lg:bottom-0 lg:left-0 lg:w-[244px] lg:overflow-auto lg:border-r lg:py-8">
      <div className="flex items-center justify-between">
        <Brand />
        <button
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          className="p-2 lg:hidden"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <nav className={(open ? 'grid' : 'hidden') + ' mt-6 gap-1 lg:mt-12 lg:grid'}>
        {links.map(([path, name, Icon]) => (
          <NavLink
            key={path}
            to={'/' + path}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              'flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold ' +
              (isActive ? 'bg-[#194d3b] text-white' : 'text-[#4e6358] hover:bg-[#e9efdf]')
            }
          >
            <Icon size={19} />
            {name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
