// Port of the `<input placeholder="Search..." oninput="liveSearchTable(this)">`
// pattern used in nearly every page's card-header — now a plain controlled
// input paired with useTableSearch.
export default function SearchInput({ value, onChange, placeholder = 'Search...', style }) {
  return <input type="text" className="form-control" style={{ maxWidth: 200, ...style }} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />;
}
