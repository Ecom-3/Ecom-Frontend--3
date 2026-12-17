import { Box, Typography } from '@mui/material';
import SafeProductImage from '../SafeProductImage/SafeProductImage';
import { useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import './CategoryCircle.css';

const CategoryCircle = ({ title, image, onClick, imageEager = false, imagePriority = false }) => {
  const { t } = useContext(AppContext);
  const label = { 'Traditional Pickles': t('traditionalPickles'), 'Premium Dry Fruits': t('premiumDryFruits'), 'Fresh Vegetables': t('freshVegetables'), 'Fresh Non-Veg': t('freshNonVeg') }[title] || title;
  return (
    <Box component="button" type="button" className="category-circle-container" onClick={onClick} aria-label={`Browse ${label}`} style={{ cursor: 'pointer', padding: 0, border: 0, background: 'transparent', textAlign: 'inherit', color: 'inherit' }}>
      <Box className="category-circle">
        {image ? <SafeProductImage src={image} alt="" aria-hidden="true" className="category-circle-img" width={96} height={96} sizes="80px" loading={imageEager ? 'eager' : 'lazy'} fetchPriority={imagePriority ? 'high' : 'auto'} /> : <Box className="category-circle-img category-circle-img-empty" aria-hidden="true">No image</Box>}
      </Box>
      <Typography className="category-circle-title" title={label}>{label}</Typography>
    </Box>
  );
};

export default CategoryCircle;
