import React from 'react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { billingService } from '../../services/billing.service';
import { Button } from '../UI/Button';

export const InvoiceDownloads: React.FC<{ invoiceId: number }> = ({ invoiceId }) => {
  const download = (format: 'pdf' | 'xml') => {
    billingService
      .downloadInvoice(invoiceId, format)
      .catch(() => toast.error('Não foi possível baixar a nota simulada.'));
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => download('pdf')}>
        Baixar PDF
      </Button>
      <Button size="sm" variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => download('xml')}>
        Baixar XML
      </Button>
    </div>
  );
};
