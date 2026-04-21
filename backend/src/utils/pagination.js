const DEFAULT_MAX_PAGE_SIZE = 100;

function parsePagination(
  query,
  { defaultPageSize = 10, maxPageSize = DEFAULT_MAX_PAGE_SIZE } = {}
) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const pageSize = Math.min(
    maxPageSize,
    Math.max(1, Number.parseInt(query.pageSize, 10) || defaultPageSize)
  );
  return { page, pageSize };
}

module.exports = { parsePagination };
