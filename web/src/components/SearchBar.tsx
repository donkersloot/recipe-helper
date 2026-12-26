interface Props {
  value: string;
  onChange: (value: string) => void;
  tags: string[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
}

export function SearchBar({ value, onChange, tags, selectedTags, onTagsChange }: Props) {
  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagsChange(selectedTags.filter((t) => t !== tag));
    } else {
      onTagsChange([...selectedTags, tag]);
    }
  };

  return (
    <div class="search-bar">
      <input
        type="search"
        class="search-input"
        placeholder="Search recipes..."
        value={value}
        onInput={(e) => onChange((e.target as HTMLInputElement).value)}
      />
      {tags.length > 0 && (
        <div class="tag-filter">
          {tags.map((tag) => (
            <button
              key={tag}
              class={`tag-btn ${selectedTags.includes(tag) ? 'active' : ''}`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
