import "./Input.css";

export default function Input({
  label,
  error,
  as = "input",
  inputProps = {},
  hint,
  className = "",
  children,
  ...controlProps
}) {
  const Control = as;
  const { id, ...props } = inputProps;
  const controlId = id || inputProps.name;
  return (
    <div className={`form-field ${className}`.trim()}>
      {label && <label className="form-field__label" htmlFor={controlId}>{label}</label>}
      {as === "input" ? (
        <Control
          className={`form-field__control${error ? " form-field__control--error" : ""}`}
          id={controlId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${controlId}-error` : undefined}
          {...controlProps}
          {...props}
        />
      ) : (
        <Control
          className={`form-field__control${error ? " form-field__control--error" : ""}`}
          id={controlId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${controlId}-error` : undefined}
          {...controlProps}
          {...props}
        >
          {children}
        </Control>
      )}
      {hint && !error && <span className="form-field__hint">{hint}</span>}
      {error && <span className="form-field__error" id={`${controlId}-error`}>{error}</span>}
    </div>
  );
}
