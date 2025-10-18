import React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  fullWidth?: boolean;
};

export function Button({ fullWidth = true, className = "", ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={[
        "inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-white font-medium",
        "hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2",
        fullWidth ? "w-full" : "",
        className,
      ].join(" ")}
    />
  );
}
