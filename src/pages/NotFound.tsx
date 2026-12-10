import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[420px] py-20 text-center">
      <div className="label">404</div>
      <h1 className="mt-3 font-display text-[30px] text-ink">No route at this path.</h1>
      <p className="mt-2 text-[13px] text-ink2">The page may have moved, or the identifier is not in this freeze.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-[2px] border border-rule bg-paper px-3.5 py-[7px] text-[12.5px] text-ink hover:border-ink3"
      >
        Return to overview
      </Link>
    </div>
  );
}
