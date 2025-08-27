import * as React from "react";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

function SelectMultiple({
  value = [],
  onValueChange,
  placeholder = "Chọn...",
  className,
  children,
  ...props
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [options, setOptions] = React.useState([]);
  const triggerRef = React.useRef(null);

  React.useEffect(() => {
    const collectOptions = (children) => {
      const opts = [];
      React.Children.forEach(children, (child) => {
        if (child?.type === SelectMultipleItem) {
          opts.push({
            value: child.props.value,
            label: child.props.children,
            disabled: child.props.disabled,
          });
        }
      });
      return opts;
    };
    setOptions(collectOptions(children));
  }, [children]);

  const handleSelect = (selectedValue) => {
    const newValue = value.includes(selectedValue)
      ? value.filter((v) => v !== selectedValue)
      : [...value, selectedValue];
    onValueChange?.(newValue);
  };

  const handleRemove = (removedValue) => {
    const newValue = value.filter((v) => v !== removedValue);
    onValueChange?.(newValue);
  };

  const handleClearAll = () => {
    onValueChange?.([]);
  };

  const getSelectedLabels = () => {
    return value.map((v) => {
      const option = options.find((opt) => opt.value === v);
      return option ? option.label : v;
    });
  };

  const selectedLabels = getSelectedLabels();

  return (
    <div className={cn("relative", className)} {...props}>
      <SelectMultipleTrigger
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        isOpen={isOpen}
        value={value}
        selectedLabels={selectedLabels}
        placeholder={placeholder}
        onRemove={handleRemove}
        onClearAll={handleClearAll}
      />

      {isOpen && (
        <SelectMultipleContent>
          {React.Children.map(children, (child) => {
            if (child?.type === SelectMultipleItem) {
              return React.cloneElement(child, {
                isSelected: value.includes(child.props.value),
                onSelect: () => handleSelect(child.props.value),
              });
            }
            return child;
          })}
        </SelectMultipleContent>
      )}
    </div>
  );
}

const SelectMultipleTrigger = React.forwardRef(
  (
    {
      className,
      isOpen,
      value,
      selectedLabels,
      placeholder,
      onRemove,
      onClearAll,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          "border-input data-[placeholder]:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 min-h-9",
          className
        )}
        {...props}
      >
        <div className="flex flex-1 flex-wrap gap-1 items-center">
          {value.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <>
              {selectedLabels.map((label, index) => (
                <span
                  key={value[index]}
                  className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs"
                >
                  {label}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(value[index]);
                    }}
                    className="ml-1 hover:bg-secondary-foreground/20 rounded-sm p-0.5"
                  >
                    <XIcon className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          {value.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClearAll();
              }}
              className="hover:bg-muted rounded-sm p-1"
              title="Xóa tất cả"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
          <ChevronDownIcon
            className={cn(
              "h-4 w-4 opacity-50 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </div>
      </button>
    );
  }
);

function SelectMultipleContent({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 absolute top-full z-50 mt-1 max-h-60 min-w-full origin-top overflow-y-auto rounded-md border shadow-md",
        className
      )}
      {...props}
    >
      <div className="p-1">{children}</div>
    </div>
  );
}

function SelectMultipleItem({
  className,
  children,
  value,
  disabled,
  isSelected,
  onSelect,
  ...props
}) {
  return (
    <div
      className={cn(
        "focus:bg-accent focus:text-accent-foreground relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none hover:bg-accent hover:text-accent-foreground",
        disabled && "pointer-events-none opacity-50",
        isSelected && "bg-accent/50",
        className
      )}
      onClick={!disabled ? onSelect : undefined}
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        {isSelected && <CheckIcon className="size-4" />}
      </span>
      <span className="flex-1">{children}</span>
    </div>
  );
}

function SelectMultipleSeparator({ className, ...props }) {
  return (
    <div
      className={cn("bg-border pointer-events-none -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

function SelectMultipleLabel({ className, ...props }) {
  return (
    <div
      className={cn(
        "text-muted-foreground px-2 py-1.5 text-xs font-medium",
        className
      )}
      {...props}
    />
  );
}

export {
  SelectMultiple,
  SelectMultipleContent,
  SelectMultipleItem,
  SelectMultipleLabel,
  SelectMultipleSeparator,
  SelectMultipleTrigger,
};
