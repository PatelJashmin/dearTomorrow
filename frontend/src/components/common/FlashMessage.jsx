import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

function FlashMessage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [notice] = useState(location.state?.notice);

  useEffect(() => {
    // Consume the navigation notice so browser history cannot replay it.
    if (location.state?.notice) {
      navigate(location.pathname + location.search + location.hash, {
        replace: true,
        state: null,
      });
    }
  }, [location, navigate]);

  return notice ? (
    <p className="notice" role="status">
      {notice}
    </p>
  ) : null;
}

export { FlashMessage };
