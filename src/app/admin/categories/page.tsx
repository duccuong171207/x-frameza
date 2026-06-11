import { getCategories } from '@/lib/data';
import { AdminCategories } from '@/components/admin/admin-categories';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · Categories' };

export default async function AdminCategoriesPage() {
  const categories = await getCategories();
  return <AdminCategories initial={categories} />;
}
