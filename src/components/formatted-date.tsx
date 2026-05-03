"use client";

import { useState, useEffect } from "react";

export function FormattedDate({ date, options }: { date: string | Date, options?: Intl.DateTimeFormatOptions }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <span className="opacity-0">Loading...</span>;
  }

  try {
    const d = typeof date === "string" ? new Date(date) : date;
    return <span>{d.toLocaleDateString("en-IN", options)}</span>;
  } catch (e) {
    return <span>Invalid Date</span>;
  }
}
