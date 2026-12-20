import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
export default function Brand() {
  return (
    <Link
      to="/"
      aria-label="TriDosha home"
      className="inline-flex items-center gap-2 text-[25px] font-semibold tracking-tight text-[#173f33]"
    >
      <span className="rounded-full bg-[#174b39] p-2 text-[#edf1c7]">
        <Sprout size={23} />
      </span>
      TriDosha
    </Link>
  );
}
