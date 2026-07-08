import * as React from "react"
import { cn } from "@/lib/utils"
import { ChevronUp, ChevronDown } from "lucide-react"

export interface NumberInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ className, ...props }, ref) => {
    const internalRef = React.useRef<HTMLInputElement>(null)

    const handleStep = (direction: 1 | -1) => {
      const input = internalRef.current
      if (!input) return
      if (direction === 1) input.stepUp()
      else input.stepDown()
      
      // Dispatch change event so React picks it up
      // In React 15.6+ we need to set the value tracker
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value"
      )?.set
      nativeInputValueSetter?.call(input, input.value)
      
      const event = new Event("input", { bubbles: true })
      input.dispatchEvent(event)
    }

    return (
      <div className="relative flex items-center w-full">
        <input
          type="number"
          className={cn(
            "flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 pr-8 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50",
            "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
            className
          )}
          ref={(node) => {
            internalRef.current = node
            if (typeof ref === "function") ref(node)
            else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node
          }}
          {...props}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex flex-col items-center justify-center bg-surface rounded-sm h-8 w-5 overflow-hidden border border-input">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => handleStep(1)}
            className="flex-1 flex items-center justify-center w-full hover:bg-muted text-muted-foreground transition-colors"
          >
            <ChevronUp className="h-3 w-3" />
          </button>
          <div className="h-[1px] w-full bg-input" />
          <button
            type="button"
            tabIndex={-1}
            onClick={() => handleStep(-1)}
            className="flex-1 flex items-center justify-center w-full hover:bg-muted text-muted-foreground transition-colors"
          >
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>
      </div>
    )
  }
)
NumberInput.displayName = "NumberInput"

export { NumberInput }
