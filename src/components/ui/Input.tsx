"use client";

import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-charcoal mb-1.5">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`
            w-full px-4 py-2.5 rounded-xl
            bg-white border border-slate-light
            text-charcoal placeholder:text-slate-light
            transition-all duration-200
            focus:outline-none focus:ring-2 focus:ring-pine/50 focus:border-pine
            disabled:opacity-50 disabled:cursor-not-allowed
            ${error ? "border-cranberry focus:ring-cranberry/50" : ""}
            ${className}
          `}
          {...props}
        />
        {error && (
          <p className="mt-1 text-sm text-cranberry">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
