import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Header } from "../components/Header";

describe("Header", () => {
  it("renders Ghost Studio brand mark without using an h1 element", () => {
    render(<Header />);

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByText("Ghost Studio")).toBeInTheDocument();
  });

  it("renders accessible navigation links to #hero and #team-members without admin/login controls", () => {
    render(<Header />);

    const introLink = screen.getByRole("link", { name: "Giới thiệu" });
    const membersLink = screen.getByRole("link", { name: "Thành viên" });

    expect(introLink).toHaveAttribute("href", "#hero");
    expect(membersLink).toHaveAttribute("href", "#team-members");

    expect(
      screen.queryByRole("button", { name: /admin|quản trị|đăng nhập|login/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /admin|quản trị|đăng nhập|login/i })
    ).not.toBeInTheDocument();
  });

  it("opens Blocks Blue with Alt+Shift+P without capturing other modifiers", () => {
    render(<Header />);

    const link = screen.getByRole("link", { name: "Blocks Blue" });
    expect(link).toHaveAttribute("href", "/portfolioo/");
    expect(link).toHaveAttribute("aria-keyshortcuts", "Alt+Shift+P");

    const onOpen = vi.fn((event: MouseEvent) => event.preventDefault());
    link.addEventListener("click", onOpen);

    fireEvent.keyDown(window, { code: "KeyP", altKey: true });
    fireEvent.keyDown(window, { code: "KeyP", altKey: true, shiftKey: true, ctrlKey: true });
    expect(onOpen).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { code: "KeyP", altKey: true, shiftKey: true });
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
