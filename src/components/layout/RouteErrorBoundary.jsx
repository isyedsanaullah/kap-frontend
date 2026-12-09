import { Component } from 'react';
import { AlertCircleIcon } from '@hugeicons/core-free-icons';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * RouteErrorBoundary — Catches chunk load or unexpected render errors cleanly
 */
export class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected error rendering this view.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="p-8 max-w-lg mx-auto my-8 text-center space-y-4">
          <div className="mx-auto flex items-center justify-center size-14 rounded-2xl bg-[#DC2626]/12 text-[#B91C1C] dark:text-[#F87171]">
            <HugeIcon icon={AlertCircleIcon} size={28} tone="inherit" />
          </div>
          <div className="space-y-1">
            <h2 className="text-h5 text-t-primary">Something went wrong</h2>
            <p className="text-body-2 text-t-secondary">{this.state.message}</p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button variant="stroke" onClick={() => this.setState({ hasError: false, message: '' })}>
              Try Again
            </Button>
            <Button variant="primary" onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </div>
        </Card>
      );
    }

    return this.props.children;
  }
}

export default RouteErrorBoundary;
