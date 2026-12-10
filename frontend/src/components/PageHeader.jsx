import "./PageHeader.css";

export default function PageHeader({ title, description, actions, back }) {
  return (
    <header className="page-header">
      <div className="page-header__copy">
        {back}
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}
