import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import PageWrapper from "./PageWrapper";

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar />
        <PageWrapper>{children}</PageWrapper>
      </div>
    </div>
  );
}