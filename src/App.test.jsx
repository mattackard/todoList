import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DndProvider } from 'react-dnd';
import { TestBackendImpl } from 'react-dnd-test-backend';
import AppWithDragDrop, { App } from './App';

// Capture the real hooks' connections without adding test attributes to the UI.
function renderWithTestBackend() {
  let backend;
  const sources = new Map();
  const targets = new Map();
  const createBackend = (manager, context) => {
    backend = new TestBackendImpl(manager, context);
    backend.connectDragSource = (id, node) => {
      sources.set(node, id);
      return () => sources.delete(node);
    };
    backend.connectDropTarget = (id, node) => {
      targets.set(node, id);
      return () => targets.delete(node);
    };
    return backend;
  };
  render(<DndProvider backend={createBackend} context={{}}><App /></DndProvider>);
  return { backend, sources, targets };
}

function addTodo(text, { tag, deadline } = {}) {
  const input = document.getElementById('todoText');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: text } });
  if (deadline) {
    fireEvent.change(document.getElementById('inputDeadline'), { target: { value: deadline } });
  }
  if (tag) {
    fireEvent.change(screen.getByPlaceholderText('Add tags'), { target: { value: tag } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Tag' }));
  }
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
}

function todoOrder() {
  return Array.from(document.querySelectorAll('#listContainer .todoItemText'), node => node.textContent);
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('renders the production mouse/touch provider and creates a draggable todo', () => {
  render(<AppWithDragDrop />);
  expect(screen.getByRole('heading', { name: 'Todo List' })).toBeTruthy();
  addTodo('Buy milk');
  expect(screen.getByText('Buy milk').closest('li').draggable).toBe(true);
});

it('creates, edits, completes, filters, sorts, and deletes todos', () => {
  vi.useFakeTimers();
  renderWithTestBackend();
  addTodo('Later task', { tag: 'home', deadline: '2027-12-20' });
  addTodo('Earlier task', { tag: 'work', deadline: '2027-12-18' });
  act(() => vi.advanceTimersByTime(500));

  const filter = screen.getByRole('combobox');
  fireEvent.change(filter, { target: { value: 'Sort by Deadline' } });
  expect(todoOrder()).toEqual(['Earlier task', 'Later task']);
  fireEvent.change(filter, { target: { value: 'home' } });
  expect(todoOrder()).toEqual(['Later task']);
  fireEvent.change(filter, { target: { value: 'No Filter' } });

  let earlier = screen.getByText('Earlier task').closest('li');
  fireEvent.click(within(earlier).getByTitle('Edit todo list item'));
  fireEvent.change(document.getElementById('editTodoText'), { target: { value: 'Updated task' } });
  // Changing the text also changes the legacy item key, so locate the new modal.
  const modal = document.getElementById('editModal');
  fireEvent.change(within(modal).getByDisplayValue('2027-12-18'), { target: { value: '2027-12-17' } });
  fireEvent.click(within(modal).getByTitle('Save Changes'));
  earlier = screen.getByText('Updated task').closest('li');
  fireEvent.click(within(earlier).getByTitle('Mark Todo as Complete'));
  fireEvent.change(filter, { target: { value: 'Complete' } });
  expect(todoOrder()).toEqual(['Updated task']);

  fireEvent.click(within(earlier).getByTitle('Delete this Todo Item'));
  act(() => vi.advanceTimersByTime(400));
  expect(todoOrder()).toEqual([]);
  expect(within(filter).queryByRole('option', { name: 'work' })).toBeNull();
  fireEvent.change(filter, { target: { value: 'No Filter' } });
  expect(todoOrder()).toEqual(['Later task']);
});

it('removes unused tag filters after the removal animation', () => {
  vi.useFakeTimers();
  renderWithTestBackend();
  addTodo('Tagged task', { tag: 'home' });
  act(() => vi.advanceTimersByTime(500));
  fireEvent.click(screen.getByTitle('Edit todo list item'));
  fireEvent.click(within(document.getElementById('editModal')).getByRole('button', { name: '✖' }));
  act(() => vi.advanceTimersByTime(200));
  expect(screen.queryByRole('option', { name: 'home' })).toBeNull();
});

it('reorders through the drag hooks when the pointer crosses the target midpoint', () => {
  const { backend, sources, targets } = renderWithTestBackend();
  addTodo('First task');
  addTodo('Second task');
  const first = screen.getByText('First task').closest('li');
  const second = screen.getByText('Second task').closest('li');
  vi.spyOn(second, 'getBoundingClientRect').mockReturnValue({ top: 100, bottom: 200 });

  act(() => backend.simulateBeginDrag([sources.get(first)], {
    clientOffset: { x: 0, y: 20 },
    getSourceClientOffset: () => ({ x: 0, y: 0 }),
  }));
  act(() => backend.simulateHover([targets.get(second)], { clientOffset: { x: 0, y: 120 } }));
  expect(todoOrder()).toEqual(['First task', 'Second task']);
  act(() => backend.simulateHover([targets.get(second)], { clientOffset: { x: 0, y: 180 } }));
  // React DnD exposes the previous pointer position during a hover dispatch.
  act(() => backend.simulateHover([targets.get(second)], { clientOffset: { x: 0, y: 180 } }));
  expect(todoOrder()).toEqual(['Second task', 'First task']);
  act(() => {
    backend.simulateDrop();
    backend.simulateEndDrag();
  });
});

it('prevents dragging an item while it is being edited', () => {
  const { backend, sources } = renderWithTestBackend();
  addTodo('Editable task');
  fireEvent.click(screen.getByTitle('Edit todo list item'));
  act(() => backend.simulateBeginDrag([sources.get(screen.getByText('Editable task').closest('li'))]));
  expect(backend.manager.getMonitor().isDragging()).toBe(false);
});
