"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Autosave } from "./engine";

export function useAutosave<T>(options: ConstructorParameters<typeof Autosave<T>>[0]) {
  const [engine] = useState(() => new Autosave<T>(options));
  useEffect(() => engine.start(), [engine]);
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  return { engine, ...snapshot };
}
