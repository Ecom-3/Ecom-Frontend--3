import { Box, Button, MenuItem, Select } from '@mui/material';

const HomeSearchControls = ({
  panel,
  sharedCategories,
  searchCategory,
  setSearchCategory,
  searchPrice,
  setSearchPrice,
  searchRating,
  setSearchRating,
  searchAvailability,
  setSearchAvailability,
  searchSort,
  setSearchSort,
  resetSearchFilters,
  searchFilterCount,
}) => {
  if (panel === 'sort') {
    return <Box className="home-search-panel home-sort-panel">
      <Select size="small" value={searchSort} onChange={(event) => setSearchSort(event.target.value)}>
        <MenuItem value="popularity">Popularity</MenuItem>
        <MenuItem value="newest">Newest</MenuItem>
        <MenuItem value="price-low">Price Low to High</MenuItem>
        <MenuItem value="price-high">Price High to Low</MenuItem>
        <MenuItem value="pickup">Pickup</MenuItem>
        <MenuItem value="offers">Offers</MenuItem>
        <MenuItem value="under30">Delivery time: fastest first</MenuItem>
      </Select>
    </Box>;
  }

  return <Box className="home-search-panel">
    <Select size="small" value={searchCategory} onChange={(event) => setSearchCategory(event.target.value)}>
      <MenuItem value="all">All Categories</MenuItem>
      {sharedCategories.map((category) => <MenuItem key={category.id} value={category.name}>{category.name}</MenuItem>)}
    </Select>
    <Select size="small" value={searchPrice} onChange={(event) => setSearchPrice(event.target.value)}>
      <MenuItem value="all">All Prices</MenuItem>
      <MenuItem value="150">Under ₹150</MenuItem>
      <MenuItem value="200">Under ₹200</MenuItem>
      <MenuItem value="300">Under ₹300</MenuItem>
    </Select>
    <Select size="small" value={searchRating} onChange={(event) => setSearchRating(event.target.value)}>
      <MenuItem value="all">All Ratings</MenuItem>
      <MenuItem value="4">4 stars &amp; above</MenuItem>
      <MenuItem value="5">5 stars only</MenuItem>
    </Select>
    <Select size="small" value={searchAvailability} onChange={(event) => setSearchAvailability(event.target.value)}>
      <MenuItem value="all">All Availability</MenuItem>
      <MenuItem value="pickup">Pickup Available</MenuItem>
      <MenuItem value="under30">Under 30 min</MenuItem>
    </Select>
    {searchFilterCount > 0 && <Button sx={{ mt: 2 }} onClick={resetSearchFilters}>Reset filters</Button>}
  </Box>;
};

export default HomeSearchControls;
