import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HeroSection } from "../components/HeroSection";

describe("HeroSection", () => {
  it("renders a single h1, slogan, orientation paragraph > 20 chars, and 4 role discipline badges", () => {
    render(<HeroSection />);

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Ghost Studio");

    expect(
      screen.getByText("Xây dựng sản phẩm số tinh gọn, minh bạch và bền vững")
    ).toBeInTheDocument();

    const orientation = screen.getByText(/Đội ngũ kỹ thuật đa chức năng/i);
    expect(orientation.tagName).toBe("P");
    expect(orientation.textContent?.trim().length ?? 0).toBeGreaterThan(20);

    for (const roleCode of ["PM", "BA", "FE", "BE"]) {
      expect(screen.getByText(roleCode)).toBeInTheDocument();
    }
  });

  it("smoothly scrolls to #team-members when clicking the primary CTA without mutating pathname", async () => {
    const user = userEvent.setup();
    const scrollIntoViewMock = vi.fn();

    render(
      <>
        <HeroSection />
        <section id="team-members">Members target</section>
      </>
    );

    const targetSection = document.getElementById("team-members");
    expect(targetSection).not.toBeNull();
    if (targetSection) {
      targetSection.scrollIntoView = scrollIntoViewMock;
    }

    const cta = screen.getByRole("link", { name: /Khám phá đội ngũ/i });
    expect(cta).toHaveAttribute("href", "#team-members");

    const initialPathname = window.location.pathname;
    await user.click(cta);

    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start"
    });
    expect(window.location.pathname).toBe(initialPathname);
  });
});
