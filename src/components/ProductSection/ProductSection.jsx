import { Children, useContext, useRef, useState, useEffect } from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import KeyboardArrowLeftIcon from '@mui/icons-material/KeyboardArrowLeft';
import './ProductSection.css';
import { AppContext } from '../../context/AppContext';

const ProductSection = ({ title, subtitle, children, hasViewAll = true, onViewAll, skeletonVariant = 'products' }) => {
  const { t, catalogLoading, catalogError } = useContext(AppContext);
  const empty = Children.toArray(children).length === 0;
  const scrollRef = useRef(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 0);
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 1);
    }
  };

  useEffect(() => {
    // Initial check after children render
    const timeout = setTimeout(handleScroll, 100);
    window.addEventListener('resize', handleScroll);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('resize', handleScroll);
    };
  }, [children]);

  const scroll = (offset) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <Box className="product-section">
      <Box className="section-header">
        <Box>
          <Typography component="h2" className="section-title">{title}</Typography>
          {subtitle && <Typography className="section-subtitle">{subtitle}</Typography>}
        </Box>
        {hasViewAll && onViewAll && <Typography role="button" tabIndex={0} onClick={onViewAll} onKeyDown={(event) => event.key === 'Enter' && onViewAll()} sx={{ cursor: 'pointer' }}>{t('viewAll')}</Typography>}
      </Box>
      <Box className="section-content-wrapper">
        {showLeftArrow && (
          <IconButton className="scroll-arrow scroll-arrow-left" aria-label={`Scroll ${title} products left`} onClick={() => scroll(-250)}>
            <KeyboardArrowLeftIcon />
          </IconButton>
        )}
        <Box className="section-content" ref={scrollRef} onScroll={handleScroll} tabIndex={empty ? undefined : 0} role={empty ? undefined : 'region'} aria-label={empty ? undefined : `${title} products`}>
          {empty ? catalogLoading ? <Box className={`product-section-skeleton product-section-skeleton-${skeletonVariant}`} aria-hidden="true">{skeletonVariant === 'categories' ? Array.from({ length: 5 }, (_, index) => <Box className="product-section-skeleton-category" key={index}><Box /><Box /></Box>) : Array.from({ length: 4 }, (_, index) => <Box className="product-section-skeleton-card" key={index}><Box className="product-section-skeleton-image" /><Box className="product-section-skeleton-line" /><Box className="product-section-skeleton-line short" /><Box className="product-section-skeleton-line button" /></Box>)}</Box> : <Typography color="text.secondary" role="status">{catalogError ? 'Products could not be loaded. Please retry above.' : 'No products available in this section.'}</Typography> : children}
        </Box>
        {!empty && showRightArrow && (
          <IconButton className="scroll-arrow scroll-arrow-right" aria-label={`Scroll ${title} products right`} onClick={() => scroll(250)}>
            <KeyboardArrowRightIcon />
          </IconButton>
        )}
      </Box>
    </Box>
  );
};

export default ProductSection;
