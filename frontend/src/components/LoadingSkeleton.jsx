import "./LoadingSkeleton.css";

export default function LoadingSkeleton({ lines = 3, className = "" }) {
  return (
    <div className={`skeleton-stack ${className}`.trim()} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: lines }, (_, index) => <span className="skeleton-line" key={index} />)}
    </div>
  );
}
