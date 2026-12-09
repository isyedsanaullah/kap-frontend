// src/pages/products/ProductNew.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Add01Icon, CheckmarkCircle02Icon, PackageIcon, WifiDisconnected01Icon } from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { cacheProduct } from '../../db/localDB';
import ContentArea, { PageHeader } from '../../components/layout/ContentArea';
import { Button, Card } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { useToast } from '../../components/shared/toastContext';
import ProductFormFields from '../../features/products/components/ProductFormFields';

const INITIAL = {
  name: '',
  category: '',
  buyPrice: '',
  stock: '',
  dimensions: '',
  description: '',
};

const ProductNew = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState(INITIAL);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const buyPrice = Number(String(form.buyPrice).replace(/,/g, ''));
    const stock = Number(String(form.stock).replace(/,/g, ''));

    if (!form.name.trim()) return setError('Product name is required.');
    if (!buyPrice || buyPrice <= 0) return setError('Buy price must be a positive number.');
    if (!stock && stock !== 0) return setError('Initial stock is required.');
    if (stock < 0) return setError('Stock cannot be negative.');

    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      buyPrice,
      stock,
      dimensions: form.dimensions.trim(),
      description: form.description.trim(),
    };

    if (!isOnline) {
      const localId = `draft_prod_${Date.now()}`;
      await cacheProduct({ ...payload, _id: localId, _isDraft: true, createdAt: new Date().toISOString() });
      await addDraft(DRAFT_TYPES.CREATE_PRODUCT, payload, `New Product: ${payload.name}`);
      setDraftSaved(true);
      toast.info('Product saved as offline draft.');
      setTimeout(() => navigate('/drafts'), 1500);
      return;
    }

    try {
      setLoading(true);
      const created = await service.createProduct(payload);
      await cacheProduct(created);
      toast.success(`"${payload.name}" added to inventory.`);
      navigate('/products');
    } catch (err) {
      console.error('Create product error:', err);
      const msg = err.response?.data?.message || 'Failed to create product. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ContentArea maxWidthClass="max-w-5xl mx-auto">
      <PageHeader
        breadcrumbs={[{ label: 'Products', href: '/products' }, { label: 'New Product' }]}
        title="Create New Product"
        subtitle="Add a new SKU and initial stock count to your inventory"
        onNavigate={navigate}
      />

      {draftSaved && (
        <AlertBox
          variant="success"
          icon={CheckmarkCircle02Icon}
          title="Product saved as draft"
          description="Redirecting to Drafts queue..."
        />
      )}

      {!isOnline && !draftSaved && (
        <AlertBox
          variant="warning"
          icon={WifiDisconnected01Icon}
          title="You are offline"
          description="Product will be saved locally as a draft and synced once you reconnect."
        />
      )}

      {error && (
        <AlertBox
          variant="danger"
          title="Validation Error"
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
        subtitle="Fill in all required fields to add a new product"
        icon={PackageIcon}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <ProductFormFields form={form} onChange={handleChange} disabled={loading} showStock />

          <div className="sticky bottom-3 z-20 lg:static flex items-center justify-end gap-3 pt-4 border-t border-s-subtle bg-b-surface2/95 backdrop-blur-xs max-lg:p-3 max-lg:rounded-2xl max-lg:border max-lg:border-s-subtle max-lg:shadow-dropdown lg:bg-transparent">
            <Button
              type="button"
              variant="stroke"
              onClick={() => navigate('/products')}
              disabled={loading}
              className="max-lg:flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={Add01Icon}
              loading={loading}
              disabled={loading}
              className="max-lg:flex-1"
            >
              {loading ? 'Creating...' : !isOnline ? 'Save as Draft' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Card>
    </ContentArea>
  );
};

export default ProductNew;
