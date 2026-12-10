import { Link } from "react-router-dom";
import "./Button.css";

export default function Button({
  children,
  variant = "primary",
  size = "md",
  to,
  type = "button",
  className = "",
  ...props
}) {
  const classes = `button button--${variant} button--${size} ${className}`.trim();
  if (to) return <Link className={classes} to={to} {...props}>{children}</Link>;
  return <button className={classes} type={type} {...props}>{children}</button>;
}
