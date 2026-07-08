import React from 'react'
import { Search } from 'lucide-react'

export interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  wrapperClassName?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, wrapperClassName, ...props }, ref) => {
    return (
      <div className={`relative w-full ${wrapperClassName || ''}`}>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] dark:text-[#71717A] pointer-events-none" />
        <input
          type="search"
          ref={ref}
          className={`
            w-full h-9 pl-9 pr-4 py-2 rounded-md outline-none text-sm transition-all duration-200
            
            /* Light Mode */
            bg-[#FFFFFF] 
            border border-[#D6DBE4] hover:border-[#BFC7D4]
            text-[#111827] placeholder:text-[#6B7280]
            focus:border-[#2563EB] focus:ring-[3px] focus:ring-[#2563EB]/10
            
            /* Dark Mode */
            dark:bg-[#111113] 
            dark:border-[#2A2A30] dark:hover:border-[#3F3F46]
            dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA]
            dark:focus:border-[#3B82F6] dark:focus:ring-[3px] dark:focus:ring-[#3B82F6]/20
            
            /* Custom classes */
            ${className || ''}
          `}
          {...props}
        />
      </div>
    )
  }
)

SearchInput.displayName = 'SearchInput'
