"use client"

import type { ReactNode } from "react"
import { Component } from "react"
import { Button } from "@/components/ui/button"

interface ErrorBoundaryProps {
  children: ReactNode
  onRetry?: () => void
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  handleRetry = () => {
    this.setState({ hasError: false })
    this.props.onRetry?.()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-white/5 px-8 py-10 text-center">
          <h3 className="text-lg font-semibold">Failed to load</h3>
          <p className="mt-2 text-sm text-muted-foreground">Something went wrong. Try again.</p>
          <Button className="mt-4" onClick={this.handleRetry}>Retry</Button>
        </div>
      )
    }

    return this.props.children
  }
}
