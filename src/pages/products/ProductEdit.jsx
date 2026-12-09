// src/pages/products/ProductEdit.jsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PencilEdit02Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import service from '../../api/service';
import ContentArea, { PageHeader } from '../../components/layout/ContentArea';
import { Button, Card } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { FullPageLoader } from '../../components/shared/Loaders';
import { useToast } from '../../components/shared/toastContext';
import ProductFormFields from '../../features/products/components/ProductFormFields';

const ProductEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [form, setForm] = useState({ name: '', category: '', buyPrice: '', dimensions: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await service.getProductById(id);
        const p = data?.product || data;
        setForm({
          name: p.name || '',
          category: p.category || '',
          buyPrice: p.buyPrice ?? '',
          dimensions: p.dimensions || '',
          description: p.description || '',
        });
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load product.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const buyPrice = Number(String(form.buyPrice).replace(/,/g, ''));
    if (!form.name.trim()) return setError('Product name is required.');
    if (!buyPrice || buyPrice <= 0) return setError('Buy price must be a positive number.');

    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      buyPrice,
      dimensions: form.dimensions.trim(),
      description: form.description.trim(),
    };

    try {
      setSaving(true);
      await service.updateProduct(id, payload);
      toast.success('Product updated.');
      navigate(`/products/${id}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update product.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <FullPageLoader label="Loading product details..." />;
  }

  return (
    <ContentArea maxWidthClass="max-w-5xl mx-auto">
      <PageHeader
        breadcrumbs={[
          { label: 'Products', href: '/products' },
          { label: form.name || 'Product', href: `/products/${id}` },
          { label: 'Edit' },
        ]}
        title="Edit Product"
        subtitle="Update SKU metadata and buy pricing"
        onNavigate={navigate}
      />

      {error && (
        <AlertBox
          variant="danger"
          title="Save Error"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      <Card
        title="Product Details"
        subtitle='Update fields below. Stock quantity is managed via "Add Stock".'
        icon={PencilEdit02Icon}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <ProductFormFields form={form} onChange={handleChange} disabled={saving} showStockHint />

          <div className="sticky bottom-3 z-20 lg:static flex items-center justify-end gap-3 pt-4 border-t border-s-subtle bg-b-surface2/95 backdrop-blur-xs max-lg:p-3 max-lg:rounded-2xl max-lg:border max-lg:border-s-subtle max-lg:shadow-dropdown lg:bg-transparent">
            <Button
              type="button"
              variant="stroke"
              onClick={() => navigate(`/products/${id}`)}
              disabled={saving}
              className="max-lg:flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={Tick02Icon}
              loading={saving}
              disabled={saving}
              className="max-lg:flex-1"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </ContentArea>
  );
};

export default ProductEdit;
