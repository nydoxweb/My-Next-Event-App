export const normalizeEventTags = (tags: unknown): string[] => {
    const values = Array.isArray(tags) ? tags : [tags];
    const seen = new Set<string>();

    return values
        .filter((tag): tag is string => typeof tag === "string")
        .flatMap((tag) => tag.split(","))
        .map((tag) => tag.trim())
        .filter((tag) => {
            const normalizedTag = tag.toLowerCase();

            if (!normalizedTag || seen.has(normalizedTag)) {
                return false;
            }

            seen.add(normalizedTag);
            return true;
        });
};