import React from "react";

type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function Input(props: InputProps) {
  return (
    <input
      {...props}
      className={[
        "block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm",
        "focus:border-indigo-500 focus:ring-indigo-500",
        props.className || "",
      ].join(" ")}
    />
  );
}
