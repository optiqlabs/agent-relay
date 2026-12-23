import { EllipsisH } from '@primeicons/react/ellipsis-h';
import { Button } from '@primereact/ui/button';
import { Menu } from '@primereact/ui/menu';
import type { AgentMenuProps } from '../interfaces/agent-menu-props.interface';
import './agent-menu.css';

/** The less common actions of an agent. */
export function AgentMenu({ name, items, onPick }: AgentMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        as={Button}
        size="small"
        variant="text"
        severity="secondary"
        iconOnly
        aria-label={`More for ${name}`}
      >
        <EllipsisH />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={4}>
          <Menu.Popup className="agent-menu">
            <Menu.List>
              {items.map(({ label, opens }) => (
                <Menu.Item key={opens} onSelect={() => onPick(opens)}>
                  {label}
                </Menu.Item>
              ))}
            </Menu.List>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
