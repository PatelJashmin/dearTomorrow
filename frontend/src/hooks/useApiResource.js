import { useEffect, useState } from "react";

const loadingState = { status: "loading", data: null, error: null };

function useApiResource(load) {
  const [state, setState] = useState(loadingState);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load({ signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted)
          setState({ status: "ready", data, error: null });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ status: "error", data: null, error });
      });
    return () => controller.abort();
  }, [load, attempt]);

  function retry() {
    setState(loadingState);
    setAttempt((previous) => previous + 1);
  }

  return { ...state, retry };
}

export { useApiResource };
