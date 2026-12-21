import { clsx } from "clsx";
import "./index.scss";

const Button = ({ text, onClick, className = "", children = null, href = null, icon = null, loading = false }) => {
  const renderContent = () => {
    if (icon || text) {
      return (
        <div className="button-content">
          {icon && <>{icon}</>}
          {text && <>{text}</>}
        </div>
      );
    }

    return children;
  };

  const handleClick = (e) => {
    if (loading) return;
    if (typeof onClick === "function") {
      onClick(e);
    } else if (onClick) {
      window.location.href = onClick;
    }
  };

  const TagName = href ? "a" : "div";

  return (
    <TagName className={clsx("btn", className, { loading })} onClick={handleClick} {...(href && { href })}>
      {renderContent()}
    </TagName>
  );
};

export default Button;
