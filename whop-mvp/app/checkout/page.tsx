import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata = {
  title: "Checkout",
};

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <CheckoutForm />
    </div>
  );
}
