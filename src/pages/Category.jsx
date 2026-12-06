/** @file Category.jsx — Scoped tool discovery from registry-derived category URLs. @license MIT */
import { useParams } from 'react-router-dom';
import { toolRegistry } from '../lib/toolRegistry';
import { getCategoryRoutes } from '../lib/toolFilters';
import DirectoryGrid from '../components/DirectoryGrid';
import NotFound from '../components/NotFound';
export default function Category(){
  const {slug}=useParams();
  const route=getCategoryRoutes(toolRegistry).find(category=>category.slug===slug);
  return route ? <DirectoryGrid key={slug} category={route.category}/> : <NotFound/>;
}
