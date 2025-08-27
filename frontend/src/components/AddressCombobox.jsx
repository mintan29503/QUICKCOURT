"use client";

import React, { useState, useEffect } from "react";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const normalFontStyle = { fontWeight: "normal !important" };

export function AddressCombobox({
  options = [],
  value,
  onSelect,
  placeholder = "Chọn...",
  searchPlaceholder = "Tìm kiếm...",
  emptyText = "Không tìm thấy.",
  loading = false,
  disabled = false,
  className = "",
  width = "w-full",
  initialName = "", // Thêm prop mới
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    console.log(
      `AddressCombobox value: ${value}, options count: ${options?.length || 0}`
    );
  }, [value, options]);

  const normalizedOptions = React.useMemo(() => {
    console.log("AddressCombobox received options:", options);

    if (!options) return [];

    try {
      if (typeof options === "string") {
        const parsed = JSON.parse(options);

        if (parsed && Array.isArray(parsed)) {
          return parsed;
        }

        if (
          parsed.json &&
          Array.isArray(parsed.json) &&
          parsed.json.length > 0
        ) {
          const jsonData = parsed.json[0];
          return Object.keys(jsonData)
            .filter((key) => key !== "_id")
            .map((key) => ({
              ...jsonData[key],
              code: key,
            }));
        }
        return [];
      }

      if (Array.isArray(options) && options.length > 0) {
        if (
          typeof options[0] === "object" &&
          Object.keys(options[0]).some((key) => !isNaN(key))
        ) {
          const jsonData = options[0];
          return Object.keys(jsonData)
            .filter((key) => key !== "_id" && !isNaN(key))
            .map((key) => ({
              ...jsonData[key],
              code: key,
            }));
        }

        return options.map((item) => ({
          name: item.name || item.name_with_type,
          code: item.code,
          slug: item.slug,
          type: item.type,
          name_with_type: item.name_with_type,
        }));
      }

      if (
        options &&
        options.json &&
        Array.isArray(options.json) &&
        options.json.length > 0
      ) {
        const jsonData = options.json[0];
        return Object.keys(jsonData)
          .filter((key) => key !== "_id")
          .map((key) => ({
            ...jsonData[key],
            code: key,
          }));
      }

      if (options && typeof options === "object" && !Array.isArray(options)) {
        return Object.keys(options)
          .filter((key) => key !== "_id")
          .map((key) => ({
            ...options[key],
            code: key,
          }));
      }

      return [];
    } catch (error) {
      console.error("Error parsing options:", error);
      return [];
    }
  }, [options]);

  const selectedOption = normalizedOptions.find(
    (option) => option.code === value
  );

  const displayName = React.useMemo(() => {
    if (selectedOption) return selectedOption.name;
    if (loading) return "Đang tải...";
    // Nếu có value và có initialName, ưu tiên hiển thị initialName
    if (value && initialName) return initialName;
    if (value) return `Mã: ${value}`; // Fallback nếu không có initialName
    return placeholder;
  }, [selectedOption, value, loading, placeholder, initialName]);

  const handleSelect = (selectedValue) => {
    const option = normalizedOptions.find((opt) => opt.code === selectedValue);
    if (option) {
      onSelect(selectedValue, option);
      setOpen(false);
    }
  };

  return (
    <div className={width}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full justify-between font-normal",
              className,
              disabled && "opacity-50 cursor-not-allowed"
            )}
            disabled={disabled || loading}
            style={normalFontStyle}
          >
            <span className="truncate font-normal" style={normalFontStyle}>
              {displayName}
            </span>
            {loading ? (
              <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="p-0 z-50"
          align="start"
          sideOffset={4}
          style={{
            width: "var(--radix-popover-trigger-width)",
            minWidth: "100%",
            maxWidth: "100%",
          }}
        >
          <Command className="address-combobox-command">
            <CommandInput
              placeholder={searchPlaceholder}
              className="h-9 w-full p-2 border-0 focus:border-0 focus:ring-0 focus:outline-none shadow-none"
            />
            <CommandList className="max-h-[200px] overflow-auto">
              <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">
                {emptyText}
              </CommandEmpty>
              <CommandGroup>
                {normalizedOptions.map((option) => (
                  <CommandItem
                    key={option.code}
                    value={option.name}
                    onSelect={() => handleSelect(option.code)}
                    className="cursor-pointer flex items-center px-3 py-2 text-sm font-normal"
                    style={normalFontStyle}
                    data-selected={value === option.code}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4 flex-shrink-0",
                        value === option.code ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span
                      className="truncate flex-1 font-normal"
                      style={normalFontStyle}
                    >
                      {option.name}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
