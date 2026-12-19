import React from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import DesktopNav from '../components/DesktopNav';
import ItemCard from '../components/ItemCard';
import CartTab from '../components/CartTab';
import BottomNav from '../components/BottomNav';
import LoadingScreen from '../components/LoadingScreen';
import { useFood } from '../contexts/FoodContext';

const CategoryScreen: React.FC = () => {
  const { categoryId } = useParams<{ categoryId: string }>(); // categoryId is categoryName
  const { categories, foodItems, isLoading, favorites } = useFood();
  const { search } = useLocation();
  const navigate = useNavigate();
  const saved = categoryId === 'All' && new URLSearchParams(search).get('saved') === '1';

  const fancyCategoryNames = ["Quick Bites", "Hearty Meals", "Thirst Quenchers", "Sweet Cravings"];
  const isFancy = categoryId && fancyCategoryNames.includes(categoryId);

  const isSpecial = categoryId === 'All' || categoryId === 'Popular';
  const category = isSpecial
    ? {
        name: categoryId === 'All' ? 'All Items' : 'Popular Now',
        emoji: categoryId === 'All' ? 'all' : 'popular',
        color: '#f2f6f1'
      }
    : isFancy
    ? {
        name: categoryId,
        emoji: categoryId === "Quick Bites" ? "snack" : categoryId === "Hearty Meals" ? "meal" : categoryId === "Thirst Quenchers" ? "beverage" : "dessert",
        color: "#f2f6f1"
      }
    : categories.find((c) => c.name === categoryId);

  const items = saved ? foodItems.filter(item => favorites.includes(item.id)) : categoryId === 'All'
    ? foodItems
    : categoryId === 'Popular'
    ? foodItems.filter((item) => item.isPopular)
    : isFancy
    ? foodItems.filter(item => {
        const cat = (item.category || '').toLowerCase();
        if (categoryId === "Thirst Quenchers") {
          return cat.includes('beverage') || cat.includes('drink') || cat.includes('juice') || cat.includes('tea') || cat.includes('coffee');
        } else if (categoryId === "Sweet Cravings") {
          return cat.includes('dessert') || cat.includes('sweet') || cat.includes('ice') || cat.includes('bakery') || cat.includes('cake');
        } else if (categoryId === "Hearty Meals") {
          return cat.includes('meal') || cat.includes('main') || cat.includes('rice') || cat.includes('combo') || cat.includes('platter');
        } else if (categoryId === "Quick Bites") {
          const isDrink = cat.includes('beverage') || cat.includes('drink') || cat.includes('juice') || cat.includes('tea') || cat.includes('coffee');
          const isSweet = cat.includes('dessert') || cat.includes('sweet') || cat.includes('ice') || cat.includes('bakery') || cat.includes('cake');
          const isMeal = cat.includes('meal') || cat.includes('main') || cat.includes('rice') || cat.includes('combo') || cat.includes('platter');
          return !isDrink && !isSweet && !isMeal;
        }
        return false;
      })
    : foodItems.filter((item) => item.category === categoryId);

  if (isLoading && categories.length === 0) {
    return <LoadingScreen title="Loading category..." subtitle="Fetching menu items" />;
  }

  if (!category && !isLoading) return <div className="container menu-empty" role="status" style={{ padding: 24 }}>Category not found: {categoryId}</div>;

  return (
    <div className="container category-page">
      <DesktopNav />
      <Header title={saved ? 'Saved dishes' : category?.name || categoryId} />

      <main className="safe-area-bottom">
        <nav className="menu-rail" aria-label="Menu categories">
          {['All','Saved',...categories.map(c => c.name)].map((label,i) => (
            <button key={i} aria-pressed={saved ? i === 1 : i !== 1 && categoryId === label}
              onClick={() => navigate(i === 1 ? '/category/All?saved=1' : '/category/' + encodeURIComponent(label), {replace:true})}>
              {label}
            </button>
          ))}
        </nav>
        <div className="items-list" key={categoryId + search}>
          {items.map((item, index) => (
            <ItemCard
              key={item.id}
              item={item}
              isLast={index === items.length - 1}
            />
          ))}
          {items.length === 0 && !isLoading && (
            <div className="menu-empty" role="status" style={{ padding: 40, textAlign: 'center', color: 'var(--text-mid)' }}>
              {saved ? 'Tap the heart on a dish to save it here.' : 'No dishes in this category yet.'}
            </div>
          )}
        </div>
      </main>
      <CartTab />
      <BottomNav />
    </div>
  );
};

export default CategoryScreen;
