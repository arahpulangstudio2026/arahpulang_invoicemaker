/* Input angka: tidak stuck di angka 0, hanya menerima digit. */
export default function NumInput({
  value,
  onChange,
  min,
  placeholder,
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  min?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      type="text"
      inputMode="numeric"
      value={value}
      onChange={(e) => {
        const raw = e.target.value.replace(/[^0-9]/g, "");
        if (raw === "") {
          onChange("");
        } else {
          const num = parseInt(raw, 10);
          if (min !== undefined && num < min) return;
          onChange(raw);
        }
      }}
      onFocus={(e) => {
        if (e.target.value === "0") e.target.select();
      }}
      placeholder={placeholder || "0"}
      className={className}
    />
  );
}
