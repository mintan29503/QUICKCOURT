import { useRef, useState } from 'react';
import { useReactToPrint } from 'react-to-print';
import { invoiceService } from '@/services/invoice.service';

export const usePrintInvoice = () => {
  const [invoiceData, setInvoiceData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const printRef = useRef();

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    onAfterPrint: () => {
      setInvoiceData(null);
    },
  });

  const printFromData = (data) => {
    setInvoiceData(data);
    setTimeout(() => {
      handlePrint();
    }, 100);
  };

  const printFromId = async (invoiceId) => {
    try {
      setIsLoading(true);
      const response = await invoiceService.getById(invoiceId);
      setInvoiceData(response.data);
      
      setTimeout(() => {
        handlePrint();
      }, 100);
    } catch (error) {
      console.error('Error fetching invoice data:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    printRef,
    invoiceData,
    isLoading,
    printFromData,
    printFromId,
  };
};