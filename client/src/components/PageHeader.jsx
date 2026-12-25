import { ArrowLeftIcon } from '@phosphor-icons/react';

/** The top of every page: an optional back link, the title, and its buttons. */
export default function PageHeader({ title, meta, back, children }) {
  return (
    <header className="page-header">
      {back && <a className="back" href={back.href}><ArrowLeftIcon weight="bold" aria-hidden="true" />{back.label}</a>}
      <div className="page-heading">
        <h1>{title}</h1>
        {meta && <p className="muted">{meta}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}
