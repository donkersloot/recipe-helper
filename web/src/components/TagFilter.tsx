interface Props {
  tags: string[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
}

export function TagFilter({ tags, selectedTags, onTagsChange }: Props) {
  if (tags.length === 0) return null;

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagsChange(selectedTags.filter((t) => t !== tag));
    } else {
      onTagsChange([...selectedTags, tag]);
    }
  };

  return (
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
  );
}
