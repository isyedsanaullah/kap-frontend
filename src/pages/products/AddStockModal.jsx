import { useEffect, useRef, useState } from 'react';
import { Add01Icon } from '@hugeicons/core-free-icons';
import { BottomSheet, Button, Field, SlideOverModal } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';

const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
};

const AddStockModal = ({ product, onClose, onStockAdded }) => {
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const isDesktop = useIsDesktop();

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timer);
  }, []);

  const qty = Number(quantity);
  const newStock = (Number(product?.stock) || 0) + (qty > 0 ? qty : 0);
  const hasQuantity = qty > 0;

  const handleAddStock = async () => {
    setError('');
    if (!qty || qty <= 0) {
      setError('Please enter a positive quantity.');
      inputRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      await onStockAdded(product._id, { quantity: qty, note: note.trim() });
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to add stock. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const body = (
    <div className="space-y-5">
      {/* Stock Preview Strip */}
      <div className="grid grid-cols-3 divide-x divide-s-subtle rounded-2xl bg-b-surface1 border border-s-subtle overflow-hidden">
        {[
          { label: 'Current', value: Number(product?.stock) || 0, cls: 'text-t-primary' },
          { label: 'Adding', value: hasQuantity ? `+${qty}` : '+—', cls: 'text-primary-01' },
          { label: 'New Total', value: hasQuantity ? newStock : '—', cls: 'text-[#1E7B3A] dark:text-[#3DBE63]' },
        ].map(({ label, value, cls }) => (
          <div key={label} className="py-3.5 px-2 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-t-tertiary mb-0.5">
              {label}
            </p>
            <p className={`text-h6 font-mono font-bold tabular-nums ${cls}`}>{value}</p>
          </div>
        ))}
      </div>

      {error && <AlertBox variant="danger" title="Invalid Stock Input" description={error} />}

      <div>
        <label htmlFor="add-stock-quantity" className="flex items-center mb-2 text-button text-t-primary">
          <span>
            Quantity <span className="text-[#DC2626] ml-0.5">*</span>
          </span>
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            id="add-stock-quantity"
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddStock();
            }}
            placeholder="e.g. 50"
            className="w-full h-12 pl-4.5 pr-16 bg-b-surface2 border border-s-stroke2 rounded-full text-body-2 text-t-primary outline-none transition-all hover:border-s-highlight focus:border-s-focus focus:shadow-input-typing placeholder:text-t-tertiary"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-caption text-t-tertiary font-semibold">
            units
          </span>
        </div>
      </div>

      <Field
        textarea
        id="add-stock-note"
        rows={3}
        label="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Reason for restocking, supplier info, etc."
      />
    </div>
  );

  const footer = (
    <div className="flex items-center justify-end gap-2.5 w-full">
      <Button variant="stroke" onClick={onClose} disabled={loading}>
        Cancel
      </Button>
      <Button
        variant="primary"
        icon={Add01Icon}
        loading={loading}
        disabled={loading || !hasQuantity}
        onClick={handleAddStock}
      >
        {loading ? 'Adding...' : `Add ${hasQuantity ? qty : ''} Units`}
      </Button>
    </div>
  );

  if (isDesktop) {
    return (
      <SlideOverModal
        open
        onClose={loading ? undefined : onClose}
        title={product?.name || 'Add Stock'}
        subtitle={product?.category ? `Add Stock • ${product.category}` : 'Restock product units'}
        icon={Add01Icon}
        width="w-full sm:max-w-md"
        footer={footer}
      >
        {body}
      </SlideOverModal>
    );
  }

  return (
    <BottomSheet
      open
      onClose={loading ? undefined : onClose}
      title={product?.name || 'Add Stock'}
      subtitle={product?.category ? `Add Stock • ${product.category}` : 'Restock product units'}
      footer={footer}
    >
      {body}
    </BottomSheet>
  );
};

export default AddStockModal;
