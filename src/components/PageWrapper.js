export default function PageWrapper({ children }) {
  return (
    <div className="p-6 bg-slate-900 flex-1 overflow-auto min-h-screen">
      {children}
    </div>
  );
}