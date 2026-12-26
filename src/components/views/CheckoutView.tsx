"use client";

import { StoreImage } from "@/components/ui/StoreImage";
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CircleHelp,
  ChevronDown,
  ChevronUp,
  Download,
  ImagePlus,
  Loader2,
  X,
} from "lucide-react";
import { useCart } from "@/components/cart/CartContext";
import { Price } from "@/components/ui/Price";
import { encodeBill } from "@/lib/order-bill";
import { submitOrderToGoogleSheet, type OrderPayload } from "@/lib/order-submission";
import { rememberOrderReceipt, isOrderId } from "@/lib/order-receipt";
import { OrderProductLine } from "@/components/order/OrderProductLine";

const ADMIN_DATA_URL = "https://diachiviet.com/api/v1";
const CHECKOUT_DRAFT_KEY = "seleven-checkout-draft";
const VIETNAMESE_COLLATOR = new Intl.Collator("vi", { sensitivity: "base" });

function getWardDisplayName(ward: WardOption) {
  return ward.ten.replace(/^(?:Phường|Xã)\s+/u, "");
}

interface ProvinceOption {
  ma_tinh: string;
  ten: string;
  ten_day_du: string;
  url: string;
}

interface WardOption {
  ma_xa: string;
  ten: string;
  loai: string;
}

interface AdminDataset<T> {
  dong?: T[];
}

export function CheckoutView() {
  const router = useRouter();
  const checkoutFormRef = useRef<HTMLFormElement>(null);
  const pendingWardCodeRef = useRef("");
  const { items, totalPrice, clearCart, hydrated } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [provinces, setProvinces] = useState<ProvinceOption[]>([]);
  const [wards, setWards] = useState<WardOption[]>([]);
  const [provinceCode, setProvinceCode] = useState("");
  const [wardCode, setWardCode] = useState("");
  const [provinceLoading, setProvinceLoading] = useState(true);
  const [checkoutDraftLoaded, setCheckoutDraftLoaded] = useState(false);
  const [wardLoading, setWardLoading] = useState(false);
  const [addressDataError, setAddressDataError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentModalClosing, setPaymentModalClosing] = useState(false);
  const [showAllCheckoutItems, setShowAllCheckoutItems] = useState(false);
  const [checkoutInitialVisibleCount, setCheckoutInitialVisibleCount] = useState(2);
  const [shippingInfoModalOpen, setShippingInfoModalOpen] = useState(false);
  const [shippingInfoModalClosing, setShippingInfoModalClosing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"transfer" | "cod">("transfer");
  const [receiptError, setReceiptError] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [orderResult, setOrderResult] = useState<{
    orderId: string;
  } | null>(null);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1200px)");
    const updateVisibleCount = () => setCheckoutInitialVisibleCount(desktopQuery.matches ? 3 : 2);
    updateVisibleCount();
    desktopQuery.addEventListener("change", updateVisibleCount);
    return () => desktopQuery.removeEventListener("change", updateVisibleCount);
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedDraft = window.localStorage.getItem(CHECKOUT_DRAFT_KEY);
        if (savedDraft) {
          const draft = JSON.parse(savedDraft) as Partial<{
            customerName: string;
            phone: string;
            address: string;
            note: string;
            provinceCode: string;
            wardCode: string;
          }>;
          if (typeof draft.customerName === "string") setCustomerName(draft.customerName);
          if (typeof draft.phone === "string") setPhone(draft.phone);
          if (typeof draft.address === "string") setAddress(draft.address);
          if (typeof draft.note === "string") setNote(draft.note);
          if (typeof draft.provinceCode === "string") setProvinceCode(draft.provinceCode);
          if (typeof draft.wardCode === "string") pendingWardCodeRef.current = draft.wardCode;
        }
      } catch {
        try {
          window.localStorage.removeItem(CHECKOUT_DRAFT_KEY);
        } catch {
          // Ignore inaccessible browser storage.
        }
      } finally {
        setCheckoutDraftLoaded(true);
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!checkoutDraftLoaded) return;
    try {
      window.localStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({ customerName, phone, address, note, provinceCode, wardCode }),
      );
    } catch {
      // Checkout stays usable when browser storage is unavailable.
    }
  }, [checkoutDraftLoaded, customerName, phone, address, note, provinceCode, wardCode]);

  const shippingFee = wardCode
    ? provinceCode === "01" || provinceCode === "79"
      ? 38000
      : 40000
    : null;
  const checkoutProductCount = items.reduce((count, item) => count + item.quantity, 0);
  const isCheckoutReady = Boolean(
    customerName.trim() &&
      /^0\d{9}$/.test(phone) &&
      address.trim() &&
      provinceCode &&
      wardCode &&
      !provinceLoading &&
      !wardLoading &&
      !addressDataError,
  );

  const closePaymentModal = () => {
    if (paymentModalClosing) return;
    setPaymentModalClosing(true);
    window.setTimeout(() => {
      setPaymentModalOpen(false);
      setPaymentModalClosing(false);
    }, 300);
  };

  const closeShippingInfoModal = () => {
    if (shippingInfoModalClosing) return;
    setShippingInfoModalClosing(true);
    window.setTimeout(() => {
      setShippingInfoModalOpen(false);
      setShippingInfoModalClosing(false);
    }, 300);
  };

  const openPaymentModal = () => {
    const form = checkoutFormRef.current;
    if (!form?.reportValidity()) return;
    if (!isCheckoutReady) {
      setError("Vui lòng chọn đầy đủ địa chỉ giao hàng.");
      return;
    }
    setError("");
    setPaymentModalClosing(false);
    setReceiptError(false);
    setPaymentModalOpen(true);
  };

  const selectReceipt = (file: File | null) => {
    setReceiptFile(file);
    setReceiptPreviewUrl(file ? URL.createObjectURL(file) : "");
  };

  useEffect(() => () => {
    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
  }, [receiptPreviewUrl]);

  useEffect(() => {
    let cancelled = false;

    fetch(`${ADMIN_DATA_URL}/tinh.json`)
      .then((response) => {
        if (!response.ok) throw new Error("Không tải được danh sách tỉnh/thành phố.");
        return response.json() as Promise<AdminDataset<ProvinceOption>>;
      })
      .then((data) => {
        if (!cancelled) {
          const loadedProvinces = data.dong ?? [];
          setProvinces(loadedProvinces);
          const hoChiMinhCity = loadedProvinces.find((province) =>
            province.ten.toLocaleLowerCase("vi").includes("hồ chí minh"),
          );
          if (hoChiMinhCity) {
            setWardLoading(true);
            setProvinceCode((current) => current || hoChiMinhCity.ma_tinh);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setAddressDataError(true);
      })
      .finally(() => {
        if (!cancelled) setProvinceLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!provinceCode) return;

    const province = provinces.find((item) => item.ma_tinh === provinceCode);
    const provinceSlug = province?.url.split("/").filter(Boolean).at(-1);
    if (!provinceSlug) return;

    let cancelled = false;


    fetch(`${ADMIN_DATA_URL}/xa/${provinceSlug}.json`)
      .then((response) => {
        if (!response.ok) throw new Error("Không tải được danh sách phường/xã.");
        return response.json() as Promise<AdminDataset<WardOption>>;
      })
      .then((data) => {
        if (!cancelled) {
          const loadedWards = data.dong ?? [];
          setWards(loadedWards);
          const savedWardCode = pendingWardCodeRef.current;
          if (savedWardCode && loadedWards.some((ward) => ward.ma_xa === savedWardCode)) {
            setWardCode(savedWardCode);
            pendingWardCodeRef.current = "";
          }
        }
      })
      .catch(() => {
        if (!cancelled) setAddressDataError(true);
      })
      .finally(() => {
        if (!cancelled) setWardLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [provinceCode, provinces]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!paymentModalOpen) {
      openPaymentModal();
      return;
    }
    if (!receiptFile) {
      setReceiptError(true);
      return;
    }
    const selectedProvince = provinces.find((item) => item.ma_tinh === provinceCode);
    const selectedWard = wards.find((item) => item.ma_xa === wardCode);
    if (!selectedProvince || !selectedWard) {
      setError("Vui lòng chọn tỉnh/thành phố và phường/xã.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const payload: OrderPayload = {
        createdAt: new Date().toISOString(),
        customerName,
        email: "",
        phone,
        country: "Vietnam",
        provinceCode,
        address: [address.trim(), selectedWard.ten, selectedProvince.ten_day_du]
          .filter(Boolean)
          .join(", "),
        note,
        items: items.map((i) => ({
          id: i.productId,
          title: i.title,
          model: i.model,
          color: i.color,
          option: i.option,
          warranty: i.warranty,
          price: i.price,
          quantity: i.quantity,
          subtotal: i.price * i.quantity,
          image: i.image,
          handle: i.handle,
        })),
        totalAmount: totalPrice + (shippingFee ?? 0),
        shippingFee: shippingFee ?? 0,
        currency: "VND",
        paymentMethod: paymentMethod === "transfer" ? "Chuyển Khoản" : "COD",
        receiptSelected: Boolean(receiptFile),
      };
      const result = await submitOrderToGoogleSheet(payload, await encodeBill(receiptFile));
      if (!result.ok || !isOrderId(result.orderId)) {
        throw new Error("Invalid order confirmation.");
      }
      const orderId = result.orderId;
      rememberOrderReceipt({
        orderId,
        order: payload,
        products: items.map((item) => ({ ...item })),
        receiptSelected: Boolean(receiptFile),
        accessToken: result.accessToken,
      });
      // Prevent the empty-cart guard from redirecting to the home page.
      setOrderResult({ orderId });

      clearCart();
      try {
        window.localStorage.removeItem(CHECKOUT_DRAFT_KEY);
      } catch {
        // Ignore inaccessible browser storage.
      }
      router.replace(`/checkout=${encodeURIComponent(orderId)}`);
    } catch (err) {
      setError(err instanceof Error && /bill/i.test(err.message) ? err.message : "Không thể gửi đơn hàng lúc này. Vui lòng thử lại sau.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (hydrated && items.length === 0 && !orderResult && !submitting) {
      router.replace("/");
    }
  }, [hydrated, items.length, orderResult, submitting, router]);

  if (orderResult) {
    return (
      <div className="checkout-page flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#163832]" aria-label="Đang mở đơn hàng" />
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <>
      <div className="checkout-page checkout-main mx-auto max-w-[1200px] px-4 pt-4 pb-28 md:px-6 min-[1200px]:px-8 min-[1200px]:pb-8">
      <div className="grid grid-cols-1 gap-4 min-[1200px]:gap-6 min-[1200px]:grid-cols-12">
        {/* Form */}
        <form
          id="checkout-form"
          ref={checkoutFormRef}
          onSubmit={handleSubmit}
          className="order-2 space-y-4 min-[1200px]:space-y-5 min-[1200px]:order-none min-[1200px]:col-span-7"
        >
          <div className="rounded-2xl bg-white p-3 sm:p-4 min-[1200px]:p-6">
            <h2 className="text-lg font-semibold text-[#1a1a1a]">
              Thông Tin Giao Hàng
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block whitespace-nowrap text-xs font-semibold capitalize tracking-wider text-[#666666]">
                  Tên <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nhập Tên"
                  className="w-full rounded-xl border border-[#e5e5e3] px-4 py-2.5 text-sm outline-none focus:border-[#1a1a1a]"
                />
              </div>

              <div>
                <label className="mb-1.5 block whitespace-nowrap text-xs font-semibold capitalize tracking-wider text-[#666666]">
                  SĐT <span className="text-red-600">*</span>
                </label>
                <input
                  type="tel"
                  required
                  inputMode="numeric"
                  pattern="0[0-9]{9}"
                  maxLength={10}
                  title="Số điện thoại phải có đủ 10 chữ số và bắt đầu bằng 0."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="Nhập Số Điện Thoại"
                  className="w-full rounded-xl border border-[#e5e5e3] px-4 py-2.5 text-sm outline-none focus:border-[#1a1a1a]"
                />
              </div>

              <div>
                <label className="mb-1.5 block whitespace-nowrap text-xs font-semibold capitalize tracking-wider text-[#666666]">
                  Tỉnh / TP <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    value={provinceCode}
                    disabled={provinceLoading || addressDataError}
                    onChange={(e) => {
                      pendingWardCodeRef.current = "";
                      setWardCode("");
                      setWards([]);
                      setWardLoading(Boolean(e.target.value));
                      setAddressDataError(false);
                      setProvinceCode(e.target.value);
                    }}
                    className="h-[42px] w-full appearance-none rounded-xl border border-[#e5e5e3] bg-white py-2.5 pl-4 pr-10 text-sm outline-none focus:border-[#1a1a1a]"
                  >
                    {[...provinces]
                      .sort((a, b) => VIETNAMESE_COLLATOR.compare(a.ten, b.ten))
                      .map((province) => (
                        <option key={province.ma_tinh} value={province.ma_tinh}>
                          {province.ten}
                        </option>
                      ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a1a1a]" />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block whitespace-nowrap text-xs font-semibold capitalize tracking-wider text-[#666666]">
                  Phường / Xã <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    value={wardCode}
                    disabled={!provinceCode || wardLoading || addressDataError}
                    onChange={(e) => setWardCode(e.target.value)}
                    className="h-[42px] w-full appearance-none rounded-xl border border-[#e5e5e3] bg-white py-2.5 pl-4 pr-10 text-sm outline-none focus:border-[#1a1a1a] disabled:cursor-not-allowed disabled:bg-[#f5f5f3]"
                  >
                    <option value="">
                      {wardLoading
                        ? "Đang tải phường/xã..."
                        : provinceCode
                          ? "Chọn Phường/Xã"
                          : "Chọn tỉnh/thành phố trước"}
                    </option>
                    {[...wards]
                      .sort((a, b) =>
                        VIETNAMESE_COLLATOR.compare(getWardDisplayName(a), getWardDisplayName(b)),
                      )
                      .map((ward) => (
                        <option key={ward.ma_xa} value={ward.ma_xa}>
                          {getWardDisplayName(ward)}
                        </option>
                      ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a1a1a]" />
                </div>
              </div>

              {addressDataError && (
                <p className="col-span-1 -mt-2 text-xs text-red-700 sm:col-span-2">
                  Chưa tải được danh mục địa chỉ. Vui lòng tải lại trang để thử lại.
                </p>
              )}

              <div className="col-span-1 sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold capitalize tracking-wider text-[#666666]">
                  Địa chỉ nhận hàng <span className="text-red-600">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Nhập số nhà, tên đường, căn hộ cụ thể ..."
                  className="w-full rounded-xl border border-[#e5e5e3] px-4 py-2.5 text-sm outline-none focus:border-[#1a1a1a]"
                />
              </div>

              <div className="col-span-1 sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold capitalize tracking-wider text-[#666666]">
                  Ghi Chú
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Thêm ghi chú"
                  className="w-full rounded-xl border border-[#e5e5e3] px-4 py-2.5 text-sm outline-none focus:border-[#1a1a1a]"
                />
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

          </div>
        </form>

        {/* Order Summary */}
        <div className="order-1 min-[1200px]:order-none min-[1200px]:col-span-5">
          <div className="rounded-2xl bg-white p-3 sm:p-4 min-[1200px]:p-6">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-semibold text-[#1a1a1a]">Đơn Hàng</h2>
              <span className="rounded-full bg-[#f1f1ef] px-2.5 py-1 text-xs font-semibold text-[#666666]">
                {checkoutProductCount} Sản Phẩm
              </span>
            </div>
            <ul className="mt-3 min-[1200px]:mt-4">
              {items.map((item, index) => (
                <React.Fragment key={`${item.productId}-${item.color}-${item.warranty}`}>
                    <li className={`grid overflow-hidden transition-all duration-300 ease-in-out ${showAllCheckoutItems || index < checkoutInitialVisibleCount ? "grid-rows-[1fr] py-2.5 opacity-100 min-[1200px]:py-3.5" : "grid-rows-[0fr] py-0 opacity-0"} ${index < (showAllCheckoutItems ? items.length - 1 : Math.min(items.length, checkoutInitialVisibleCount) - 1) && (showAllCheckoutItems || index < checkoutInitialVisibleCount) ? "border-b border-[#e5e5e3]" : "border-b-0"}`}>
                      <div className="min-h-0 overflow-hidden">
                        <OrderProductLine item={item} />
                      </div>
                    </li>
                  {items.length > checkoutInitialVisibleCount && index === items.length - 1 && (
                    <li className="flex justify-center pt-3 pb-0">
                      <button
                        type="button"
                        aria-expanded={showAllCheckoutItems}
                        onClick={() => setShowAllCheckoutItems((isShowingAll) => !isShowingAll)}
                        className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-[#3b8d82] hover:text-[#163832] min-[1200px]:rounded-full min-[1200px]:px-3 min-[1200px]:py-1.5 min-[1200px]:transition-colors min-[1200px]:hover:bg-[#f1f1ef]"
                      >
                        {showAllCheckoutItems ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        <span key={showAllCheckoutItems ? "collapse" : "expand"} className="checkout-toggle-label">
                          {showAllCheckoutItems ? "Thu Gọn" : `Xem Tất Cả (${items.length - checkoutInitialVisibleCount})`}
                        </span>
                      </button>
                    </li>
                  )}
                </React.Fragment>
              ))}
            </ul>

            <div className="mt-2 space-y-2 border-t border-[#e5e5e3] pt-4 text-sm min-[1200px]:mt-4">
              <div className="flex justify-between text-[#666666]">
                <span>Tạm Tính</span>
                <span><Price value={totalPrice} /></span>
              </div>
              <div className="flex justify-between text-[#666666]">
                <span>Phí Ship</span>
                {shippingFee === null ? (
                  <span className="text-red-600">Chọn Địa Chỉ Trước</span>
                ) : (
                  <Price value={shippingFee} />
                )}
              </div>
              {shippingFee !== null && (
                <div className="flex justify-between pt-2 text-base font-bold text-[#1a1a1a]">
                  <span>Tổng Cộng</span>
                  <Price value={totalPrice + shippingFee} />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={openPaymentModal}
              disabled={submitting}
              className="mt-6 hidden w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1a1a1a] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-black/85 disabled:cursor-not-allowed disabled:opacity-50 min-[1200px]:flex"
            >
              Thanh Toán Đơn Hàng
            </button>
          </div>
        </div>
      </div>
      </div>
      <div className="checkout-page fixed inset-x-0 bottom-3 z-40 pl-4 pr-2 sm:pl-6 sm:pr-3 md:pl-8 md:pr-4 min-[1200px]:hidden">
        <div className="mx-auto flex max-w-[703px] items-center gap-4 overflow-hidden rounded-3xl border border-[#e5e5e3]/60 bg-white/90 px-4 py-2.5 shadow-xl backdrop-blur-sm isolate [backface-visibility:hidden] [transform:translateZ(0)] sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#666666]">Tổng Thanh Toán</p>
            {shippingFee === null ? (
              <p className="mt-0.5 text-sm font-bold text-red-600">Chọn Địa Chỉ Trước</p>
            ) : (
              <p className="mt-0.5 text-base font-bold text-[#163832]">
                <Price value={totalPrice + shippingFee} />
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={openPaymentModal}
            disabled={submitting}
            className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-full bg-[#1a1a1a] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-black/85 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="sm:hidden">Thanh Toán</span>
            <span className="hidden sm:inline">Thanh Toán Đơn Hàng</span>
          </button>
        </div>
      </div>
      {paymentModalOpen && (
        <div
          className={`checkout-page fixed inset-0 z-[80] flex items-end justify-center overflow-clip bg-black/30 p-0 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-5 ${
            paymentModalClosing
              ? "opacity-0"
              : "payment-modal-backdrop-enter opacity-100"
          }`}
          onClick={closePaymentModal}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Chọn phương thức thanh toán"
            className={`relative flex h-auto max-h-[calc(100dvh-16px)] w-full max-w-lg flex-col rounded-t-3xl shadow-xl transition-[background-color,opacity,transform] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[85dvh] sm:rounded-3xl ${shippingInfoModalOpen && !shippingInfoModalClosing ? "bg-[#b6b7b8]" : "bg-[#f3f4f6]"} ${
              paymentModalClosing
                ? "translate-y-full opacity-0 sm:scale-[0.98]"
                : "payment-modal-panel-enter translate-y-0 opacity-100 sm:scale-100"
            }`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className={`flex min-h-0 flex-col overflow-hidden rounded-t-3xl bg-[#f3f4f6] origin-top transition-[filter,transform,scale] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-3xl ${shippingInfoModalOpen && !shippingInfoModalClosing ? "scale-[0.97] brightness-75" : "scale-100 brightness-100"}`}>
            <header className="relative flex flex-shrink-0 flex-col items-center gap-3 px-4 pb-2 pt-4">
              <button
                type="button"
                onClick={closePaymentModal}
                aria-label="Đóng"
                className="absolute left-4 top-4 flex h-9 w-9 flex-shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#e5e5e3] bg-white text-black transition-colors hover:bg-white"
              >
                <X className="h-4 w-4" strokeWidth={2.5} />
              </button>
              <div className="relative grid grid-cols-2 self-center rounded-full bg-white/70 p-1">
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#1a1a1a] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    paymentMethod === "cod" ? "translate-x-full" : "translate-x-0"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setPaymentMethod("transfer")}
                  className={`relative z-10 min-w-[112px] cursor-pointer rounded-full px-3 py-2 text-xs font-semibold transition-colors sm:min-w-[124px] sm:px-4 sm:text-sm ${
                    paymentMethod === "transfer"
                      ? "text-white"
                      : "text-[#526b66] hover:text-[#163832]"
                  }`}
                >
                  Chuyển Khoản
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cod")}
                  className={`relative z-10 min-w-[112px] cursor-pointer rounded-full px-3 py-2 text-xs font-semibold transition-colors sm:min-w-[124px] sm:px-4 sm:text-sm ${
                    paymentMethod === "cod"
                      ? "text-white"
                      : "text-[#526b66] hover:text-[#163832]"
                  }`}
                >
                  COD
                </button>
              </div>
            </header>

            <div className="min-h-0 max-h-[calc(100dvh-180px)] flex-none overflow-y-auto bg-[#f3f4f6] p-4 pt-2 pb-2 sm:max-h-[calc(85dvh-160px)] sm:p-6 sm:pt-3 sm:pb-3">
              <div className="mx-auto max-w-2xl rounded-2xl bg-white p-4 shadow-sm sm:p-5">
                {paymentMethod === "transfer" ? (
                  <div className="grid grid-cols-[9fr_11fr] items-stretch gap-5 sm:gap-6">
                    <div className="flex h-full flex-col items-center justify-start">
                      <div className="relative mx-auto w-full max-w-[136px] sm:max-w-[176px]">
                        <StoreImage
                          src="/images/qr-banking.jpg"
                          alt="Mã QR chuyển khoản"
                          className="h-auto w-full object-contain"
                        />
                      </div>
                      <div className="mt-3.5 w-full space-y-1 text-center">
                        <p className="mb-0.5! text-[12px] font-semibold text-[#1a1a1a]">VIETCOMBANK</p>
                        <p className="text-[14px] font-bold tracking-wide text-[#163832]">0461000636243</p>
                        <a
                          href="/images/qr-banking.jpg"
                          download="qr-chuyen-khoan.jpg"
                          aria-label="Tải ảnh mã QR chuyển khoản"
                          title="Tải ảnh mã QR"
                          className="mx-auto mt-1 inline-flex min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#f1f1ef] px-3 py-1 text-[10px] font-semibold text-[#163832] transition-colors hover:bg-[#e5e5e3]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Tải QR
                        </a>
                      </div>
                    </div>

                    <div className="h-full space-y-3 pt-0 sm:pl-4">
                      <div>
                        <p className="text-[9px] font-semibold text-[#1a1a1a] sm:text-xs">Tổng Tiền Đơn Hàng</p>
                        <p className="mt-0.5 text-base font-bold text-[#163832] sm:text-lg">
                          <Price value={totalPrice + (shippingFee ?? 0)} />
                        </p>
                      </div>
                      <div>
                        <p className="mb-2 text-[9px] font-semibold text-[#1a1a1a] sm:text-xs">
                          Hình Ảnh Chuyển Khoản
                        </p>
                        <input
                          id="payment-receipt"
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            selectReceipt(file);
                            setReceiptError(false);
                            event.currentTarget.value = "";
                          }}
                        />
                        {receiptPreviewUrl ? (
                          <div className="group relative max-w-[220px] overflow-hidden rounded-xl border border-[#e5e5e3]">
                            <StoreImage
                              src={receiptPreviewUrl}
                              alt="Ảnh chuyển khoản đã chọn"
                              className="h-[100px] w-full object-contain"
                            />
                            <label
                              htmlFor="payment-receipt"
                              className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/60 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                            >
                              Sửa Ảnh
                            </label>
                            <button
                              type="button"
                              onClick={() => selectReceipt(null)}
                              aria-label="Xóa ảnh chuyển khoản"
                              className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#1a1a1a] shadow-sm transition-colors hover:bg-white"
                            >
                              <X className="h-4 w-4" strokeWidth={2.5} />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor="payment-receipt"
                            className="flex h-[100px] max-w-[220px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#c9d0ce] bg-[#fafafa] px-4 text-xs font-medium text-[#526b66] transition-colors hover:bg-[#f3f4f6]"
                          >
                            <ImagePlus className="h-6 w-6" />
                            Thêm Ảnh
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-[9fr_11fr] items-stretch gap-5 sm:gap-6">
                    <div className="flex h-full flex-col items-center justify-start">
                      <div className="relative mx-auto w-full max-w-[136px] sm:max-w-[176px]">
                        <StoreImage
                          src="/images/qr-banking.jpg"
                          alt="Mã QR chuyển khoản"
                          className="h-auto w-full object-contain"
                        />
                      </div>
                      <div className="mt-3.5 w-full space-y-1 text-center">
                        <p className="mb-0.5! text-[12px] font-semibold text-[#1a1a1a]">VIETCOMBANK</p>
                        <p className="text-[14px] font-bold tracking-wide text-[#163832]">0461000636243</p>
                        <a
                          href="/images/qr-banking.jpg"
                          download="qr-chuyen-khoan.jpg"
                          aria-label="Tải ảnh mã QR chuyển khoản"
                          title="Tải ảnh mã QR"
                          className="mx-auto mt-1 inline-flex min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#f1f1ef] px-3 py-1 text-[10px] font-semibold text-[#163832] transition-colors hover:bg-[#e5e5e3]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Tải QR
                        </a>
                      </div>
                    </div>
                    <div className="h-full space-y-3 pt-0 sm:pl-4">
                      <div>
                        <p className="text-[9px] font-semibold text-[#1a1a1a] sm:text-xs">
                          Tổng Tiền Đơn Hàng
                        </p>
                        {shippingFee === null ? (
                          <p className="mt-0.5 text-[9px] font-semibold text-red-600 sm:text-xs">
                            Chọn Địa Chỉ Trước
                          </p>
                        ) : (
                          <p className="mt-0.5 text-base font-bold text-[#163832] sm:text-lg">
                            <Price value={totalPrice + shippingFee} />
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-[9px] font-semibold text-[#1a1a1a] sm:text-xs">
                          Thanh Toán Khi Nhận Hàng
                        </p>
                        <p className="mt-0.5 text-base font-bold text-[#163832] sm:text-lg">
                          <Price value={totalPrice} />
                        </p>
                      </div>
                      <div>
                        <p className="flex items-center gap-1 text-[9px] font-semibold text-[#1a1a1a] sm:text-xs">
                          Tiền Cọc Phí Ship
                          <button
                            type="button"
                            onClick={() => setShippingInfoModalOpen(true)}
                            aria-label="Thông tin tiền cọc phí ship"
                            className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-[#526b66] transition-colors hover:bg-[#f1f1ef]"
                          >
                            <CircleHelp className="h-3 w-3" />
                          </button>
                        </p>
                        {shippingFee === null ? (
                          <p className="mt-0.5 text-[9px] font-semibold text-red-600 sm:text-xs">
                            Chọn Địa Chỉ Trước
                          </p>
                        ) : (
                          <p className="mt-0.5 text-base font-bold text-red-600 sm:text-lg">
                            <Price value={shippingFee} />
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="mb-2 text-[9px] font-semibold text-[#1a1a1a] sm:text-xs">
                          Hình Ảnh Chuyển Khoản Cọc
                        </p>
                        <input
                          id="payment-receipt"
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            selectReceipt(file);
                            setReceiptError(false);
                            event.currentTarget.value = "";
                          }}
                        />
                        {receiptPreviewUrl ? (
                          <div className="group relative max-w-[220px] overflow-hidden rounded-xl border border-[#e5e5e3]">
                            <StoreImage
                              src={receiptPreviewUrl}
                              alt="Ảnh chuyển khoản cọc đã chọn"
                              className="h-[100px] w-full object-contain"
                            />
                            <label
                              htmlFor="payment-receipt"
                              className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/60 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                            >
                              Sửa Ảnh
                            </label>
                            <button
                              type="button"
                              onClick={() => selectReceipt(null)}
                              aria-label="Xóa ảnh chuyển khoản cọc"
                              className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#1a1a1a] shadow-sm transition-colors hover:bg-white"
                            >
                              <X className="h-4 w-4" strokeWidth={2.5} />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor="payment-receipt"
                            className="flex h-[100px] max-w-[220px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#c9d0ce] bg-[#fafafa] px-4 text-xs font-medium text-[#526b66] transition-colors hover:bg-[#f3f4f6]"
                          >
                            <ImagePlus className="h-6 w-6" />
                            Thêm Ảnh
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <footer className="flex-shrink-0 px-4 pb-4 pt-2 sm:px-6 sm:pb-6 sm:pt-3">
              {error && <p role="alert" className="mb-2 text-center text-sm text-red-600">{error}</p>}
              {receiptError && (
                <p role="alert" className="mb-2 text-center text-[13px] font-medium text-red-600">
                  {paymentMethod === "transfer"
                    ? "Bạn chưa thêm hình ảnh chuyển khoản."
                    : "Bạn chưa thêm hình ảnh chuyển khoản cọc phí ship."}
                </p>
              )}
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1a1a1a] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-black/85 disabled:cursor-wait disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang Gửi Đơn Hàng...
                  </>
                ) : (
                  "Xác Nhận Đặt Hàng"
                )}
              </button>
            </footer>
            </div>
            {shippingInfoModalOpen && (
              <div
                className="absolute inset-x-0 bottom-0 top-4 z-30 flex justify-center"
                onClick={closeShippingInfoModal}
              >
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-label="Tiền Cọc Phí Ship"
                  className={`no-scrollbar flex h-full max-h-full w-full max-w-none flex-col overflow-y-auto rounded-3xl bg-white p-4 ${shippingInfoModalClosing ? "shipping-info-sheet-exit" : "shipping-info-sheet-enter"}`}
                  onClick={(event) => event.stopPropagation()}
                >
                  <header className="relative flex min-h-9 items-center justify-center">
                    <button
                      type="button"
                      onClick={closeShippingInfoModal}
                      aria-label="Đóng thông tin phí ship"
                      className="absolute left-0 top-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e5e5e3] bg-white text-black"
                    >
                      <X className="h-4 w-4" strokeWidth={2.5} />
                    </button>
                    <h3 className="text-center text-sm font-bold text-[#163832]">
                      Tiền Cọc Phí Ship
                    </h3>
                  </header>
                  <p className="mt-4 text-sm leading-relaxed text-[#526b66]">
                    Tiền cọc phí ship là bắt buộc đối với mọi đơn hàng thanh toán bằng hình thức COD.
                  </p>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#526b66]">
                    <li>
                      Tiền cọc phí ship sẽ dùng để thanh toán phí ship cho đơn hàng. Khách nhận hàng chỉ cần thanh toán tiền hàng, shop không nhận được bất kì chi phí nào từ tiền cọc phí ship này vào doanh thu hay lợi nhuận sản phẩm.
                    </li>
                    <li>
                      Shop sẽ phải chịu chi phí hoàn hàng nếu đơn hàng bị boom, bị huỷ từ khách. Nên tiền cọc phí ship này chỉ là chi phí chiều đi, không phải chi phí hoàn hàng về.
                    </li>
                    <li>
                      Tỉ lệ rủi ro như trên là 50/50 cho shop và khách hàng, nên khách hàng hoan hỉ thực hiện quy trình cọc đơn hàng tiền ship cho đơn hàng giúp shop. Vì đơn hàng không hoàn thành thì ai cũng phải chịu thiệt thòi.
                    </li>
                    <li>
                      Shop chỉ là một shop nhỏ, duy trì mua bán để kiếm chút lợi nhuận. Nếu khách cảm thấy khó khăn khi phải thực hiện nghĩa vụ tiền cọc này có thể tham khảo mua hàng những bên khác không cần nhận cọc hoặc mua hàng qua các kênh khác như Shopee, Lazada. Shop xin chân thành cảm ơn
                    </li>
                    <li>
                      Với các đơn hàng có khối lượng lớn, số lượng lớn. Shop bắt buộc phải nhận cọc trước một phần tiền hàng vì rủi ro cao khi vận chuyển và sự cố khi hoàn hàng cũng như đảm bảo chất lượng khi giao đến khách hàng
                    </li>
                  </ol>
                </section>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
