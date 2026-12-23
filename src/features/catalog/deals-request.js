/** Deal filters are a separate API namespace from menu category IDs. */
export function getDealFilter(selectedId, categories) {
  if (selectedId === 'all') return 'all';
  const name = categories.find((category) => category.id === selectedId)?.name?.trim().toLowerCase();
  if (name === 'burger' || name === 'burgers') return 'burgers';
  if (name === 'pizza') return 'pizza';
  return null;
}

export function getVisibleDeals(filter, allDeals, result) {
  if (filter === 'all') return allDeals ?? [];
  return filter && result?.filter === filter && result.status === 'succeeded' ? result.deals : [];
}

export function filterMenuItems(items, selectedCategory, searchText = '') {
  const query = searchText.trim().toLowerCase();
  return items.filter((item) =>
    (selectedCategory === 'all' ? !item.isAddOn : item.categoryId === selectedCategory) &&
    (!query || item.name.toLowerCase().includes(query) || item.categoryName.toLowerCase().includes(query))
  );
}

/** Keeps only the latest selected filter's response. */
export function createDealsRequest(fetchCatalog, onState) {
  let requestVersion = 0;
  let selected = 'all';

  return {
    load(filter = selected) {
      selected = filter;
      const version = ++requestVersion;
      onState({ filter, status: 'loading', deals: [] });
      return fetchCatalog(filter === 'all' ? undefined : filter).then(
        (catalog) => {
          if (version === requestVersion) onState({ filter, status: 'succeeded', deals: catalog.deals });
        },
        (error) => {
          if (version === requestVersion) onState({ filter, status: 'failed', deals: [], error });
        }
      );
    },
    cancel() {
      requestVersion += 1;
    },
  };
}
