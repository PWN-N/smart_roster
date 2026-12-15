import { useState } from "react";
import { Search } from "lucide-react";
import "./SearchBar.css";

function SearchBar() {
  const [query, setQuery] = useState("");

  return (
    <div className="search-container">
      <Search size={18} className="search-icon" />

      <input
        type="search"
        placeholder="Search anything..."
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Search"
      />

      <kbd>⌘ K</kbd>
    </div>
  );
}

export default SearchBar;