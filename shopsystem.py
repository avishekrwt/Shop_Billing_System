import tkinter as tk
from tkinter import ttk, messagebox, font
from dataclasses import dataclass
from typing import List, Dict, Optional
import json
import os

# ===== DATA STRUCTURES =====
@dataclass
class BillItem:
    masala: str
    form: str
    grams: float
    amount: float
    rate_per_kg: float

# ===== RATE CARD =====
MASALA_RATES = {
    "Dhaniya": {"Raw": 170, "Ground": 200},
    "Haldi": {"Raw": 240, "Ground": 260},
    "Lal Mirch": {"Raw": 250, "Ground": 280},
    "Jeera": {"Raw": 280, "Ground": 300},
    "All in One Masala": {"Ground": 280},
    "Dhaniya Mix": {"Ground": 250},
}

class MasalaBillingApp:
    def __init__(self, root):
        self.root = root
        self.bill_items: List[BillItem] = []
        self.setup_ui()
        
    def setup_ui(self):
        """Setup the user interface"""
        self.root.title("🌶️ Rawat Masala - Billing System")
        self.root.geometry("600x800")  # Increased height for delete button
        self.root.resizable(True, True)
        
        # Configure styles
        self.setup_styles()
        
        # Create main container
        main_frame = ttk.Frame(self.root, padding="20")
        main_frame.pack(fill=tk.BOTH, expand=True)
        
        # Header
        header_frame = ttk.Frame(main_frame)
        header_frame.pack(fill=tk.X, pady=(0, 20))
        
        ttk.Label(
            header_frame, 
            text="🌶️Rawat Masala Billing", 
            font=("Segoe UI", 20, "bold"),
            foreground="#2c3e50"
        ).pack()

        
        ttk.Label(
            header_frame,
            text="Professional Billing System",
            font=("Segoe UI", 11),
            foreground="#7f8c8d"
        ).pack()
        
        # Input Section
        input_frame = ttk.LabelFrame(main_frame, text="Item Details", padding="15")
        input_frame.pack(fill=tk.X, pady=(0, 15))
        
        # Masala selection
        ttk.Label(input_frame, text="Masala Type:").grid(row=0, column=0, sticky=tk.W, pady=5)
        self.masala_var = tk.StringVar()
        self.masala_combo = ttk.Combobox(
            input_frame, 
            textvariable=self.masala_var,
            values=list(MASALA_RATES.keys()),
            state="readonly",
            width=25
        )
        self.masala_combo.grid(row=0, column=1, padx=(10, 0), pady=5)
        self.masala_combo.current(0)
        self.masala_combo.bind("<<ComboboxSelected>>", self.on_masala_changed)
        
        # Form selection
        ttk.Label(input_frame, text="Form:").grid(row=1, column=0, sticky=tk.W, pady=5)
        self.form_var = tk.StringVar(value="Ground")
        self.form_combo = ttk.Combobox(
            input_frame,
            textvariable=self.form_var,
            state="readonly",
            width=25
        )
        self.form_combo.grid(row=1, column=1, padx=(10, 0), pady=5)
        self.form_combo.bind("<<ComboboxSelected>>", self.on_form_changed)
        
        # Price display
        ttk.Label(input_frame, text="Rate:").grid(row=2, column=0, sticky=tk.W, pady=5)
        self.rate_label = ttk.Label(input_frame, text="₹0.00/kg", font=("Segoe UI", 10, "bold"), foreground="#27ae60")
        self.rate_label.grid(row=2, column=1, sticky=tk.W, padx=(10, 0), pady=5)
        
        # Quantity/Amount input with validation
        ttk.Label(input_frame, text="Quantity (grams):").grid(row=3, column=0, sticky=tk.W, pady=5)
        self.grams_var = tk.StringVar()
        self.grams_entry = ttk.Entry(
            input_frame,
            textvariable=self.grams_var,
            width=28
        )
        self.grams_entry.grid(row=3, column=1, padx=(10, 0), pady=5)
        self.grams_entry.bind("<KeyRelease>", self.on_grams_changed)
        
        ttk.Label(input_frame, text="Amount (₹):").grid(row=4, column=0, sticky=tk.W, pady=5)
        self.amount_var = tk.StringVar()
        self.amount_entry = ttk.Entry(
            input_frame,
            textvariable=self.amount_var,
            width=28
        )
        self.amount_entry.grid(row=4, column=1, padx=(10, 0), pady=5)
        self.amount_entry.bind("<KeyRelease>", self.on_amount_changed)
        
        # Clear individual fields button
        clear_frame = ttk.Frame(input_frame)
        clear_frame.grid(row=5, column=0, columnspan=2, pady=(10, 0))
        
        ttk.Button(
            clear_frame,
            text="Clear Quantity",
            command=lambda: self.grams_var.set(""),
            width=15  # Increased width
        ).pack(side=tk.LEFT, padx=(0, 10))
        
        ttk.Button(
            clear_frame,
            text="Clear Amount",
            command=lambda: self.amount_var.set(""),
            width=15  # Increased width
        ).pack(side=tk.LEFT)
        
        # Buttons
        button_frame = ttk.Frame(main_frame)
        button_frame.pack(fill=tk.X, pady=(0, 15))
        
        self.add_btn = ttk.Button(
            button_frame,
            text="➕ Add to Bill",
            command=self.add_to_bill,
            width=20
        )
        self.add_btn.pack(side=tk.LEFT, padx=(0, 10))
        
        ttk.Button(
            button_frame,
            text="🧹 Clear All Input",
            command=self.clear_input,
            width=15
        ).pack(side=tk.LEFT)
        
        # Bill Display with delete functionality
        bill_frame = ttk.LabelFrame(main_frame, text="Current Bill", padding="10")
        bill_frame.pack(fill=tk.BOTH, expand=True, pady=(0, 15))
        
        # Create Treeview for bill items
        columns = ("#1", "#2", "#3", "#4", "#5")
        self.bill_tree = ttk.Treeview(
            bill_frame,
            columns=columns,
            show="headings",
            height=8
        )
        
        # Define headings
        self.bill_tree.heading("#1", text="No.")
        self.bill_tree.heading("#2", text="Item")
        self.bill_tree.heading("#3", text="Form")
        self.bill_tree.heading("#4", text="Qty (g)")
        self.bill_tree.heading("#5", text="Amount (₹)")
        
        # Set column widths
        self.bill_tree.column("#1", width=40, anchor=tk.CENTER)
        self.bill_tree.column("#2", width=140)
        self.bill_tree.column("#3", width=80)
        self.bill_tree.column("#4", width=80, anchor=tk.E)
        self.bill_tree.column("#5", width=100, anchor=tk.E)
        
        # Add scrollbar
        scrollbar = ttk.Scrollbar(bill_frame, orient=tk.VERTICAL, command=self.bill_tree.yview)
        self.bill_tree.configure(yscrollcommand=scrollbar.set)
        
        self.bill_tree.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        
        # Total and actions
        bottom_frame = ttk.Frame(main_frame)
        bottom_frame.pack(fill=tk.X)
        
        self.total_label = ttk.Label(
            bottom_frame,
            text="Total: ₹0.00",
            font=("Segoe UI", 16, "bold"),
            foreground="#e74c3c"
        )
        self.total_label.pack(side=tk.LEFT, pady=10)
        
        # Delete selected item button - placed in bottom frame for better position
        self.delete_btn = ttk.Button(
            bottom_frame,
            text="🗑️ Delete Selected",
            command=self.delete_selected_item,
            width=15
        )
        self.delete_btn.pack(side=tk.RIGHT, padx=(10, 0))
        
        ttk.Button(
            bottom_frame,
            text="🧾 Generate Bill",
            command=self.generate_bill,
            width=15
        ).pack(side=tk.RIGHT, padx=(10, 0))
        
        ttk.Button(
            bottom_frame,
            text="🗑️ Clear All",
            command=self.clear_bill,
            width=15
        ).pack(side=tk.RIGHT, padx=(10, 0))
        
        # Initialize
        self.on_masala_changed()
    
    def setup_styles(self):
        """Configure ttk styles"""
        style = ttk.Style()
        style.theme_use('clam')
        
        # Configure colors
        style.configure('TLabelFrame', background='white', relief='solid')
        style.configure('TLabelFrame.Label', background='white', foreground='#2c3e50')
        style.configure('Treeview', rowheight=25)
    
    def update_rate_display(self):
        """Update the rate display label"""
        masala = self.masala_var.get()
        form = self.form_var.get()
        
        if masala in MASALA_RATES and form in MASALA_RATES[masala]:
            rate = MASALA_RATES[masala][form]
            self.rate_label.config(text=f"₹{rate}/kg")
        else:
            self.rate_label.config(text="₹0.00/kg")
    
    def on_masala_changed(self, event=None):
        """Update form options when masala changes"""
        masala = self.masala_var.get()
        if masala in MASALA_RATES:
            forms = list(MASALA_RATES[masala].keys())
            self.form_combo['values'] = forms
            self.form_var.set(forms[0] if forms else "")
            self.update_rate_display()
    
    def on_form_changed(self, event=None):
        """Update rate when form changes"""
        self.update_rate_display()
    
    def on_grams_changed(self, event=None):
        """Clear amount when grams are entered"""
        if self.grams_var.get().strip():
            self.amount_var.set("")
    
    def on_amount_changed(self, event=None):
        """Clear grams when amount is entered"""
        if self.amount_var.get().strip():
            self.grams_var.set("")
    
    def validate_inputs(self) -> Optional[Dict]:
        """Validate all inputs and return data if valid"""
        try:
            masala = self.masala_var.get()
            form = self.form_var.get()
            grams_str = self.grams_var.get().strip()
            amount_str = self.amount_var.get().strip()
            
            # Check masala and form
            if masala not in MASALA_RATES:
                raise ValueError("Please select a valid masala")
            
            if form not in MASALA_RATES[masala]:
                raise ValueError(f"'{form}' not available for {masala}")
            
            # Check that we have either grams or amount
            if not grams_str and not amount_str:
                raise ValueError("Enter either quantity or amount")
            
            # Parse values
            if grams_str:
                grams = float(grams_str)
                if grams <= 0:
                    raise ValueError("Quantity must be positive")
                # Round to nearest 5g
                grams = round(grams / 5) * 5
                
                # Calculate amount
                rate = MASALA_RATES[masala][form]
                amount = grams * (rate / 1000)
                
            elif amount_str:
                amount = float(amount_str)
                if amount <= 0:
                    raise ValueError("Amount must be positive")
                
                # Calculate grams
                rate = MASALA_RATES[masala][form]
                grams = (amount * 1000) / rate
                # Round to nearest 5g
                grams = round(grams / 5) * 5
                
                # Recalculate amount with rounded grams
                amount = grams * (rate / 1000)
            
            return {
                'masala': masala,
                'form': form,
                'grams': grams,
                'amount': amount,
                'rate': rate
            }
            
        except ValueError as e:
            messagebox.showerror("Input Error", str(e))
            return None
    
    def add_to_bill(self):
        """Add item to bill"""
        data = self.validate_inputs()
        if not data:
            return
        
        # Create bill item
        item = BillItem(
            masala=data['masala'],
            form=data['form'],
            grams=data['grams'],
            amount=data['amount'],
            rate_per_kg=data['rate']
        )
        
        # Add to list
        self.bill_items.append(item)
        
        # Add to treeview
        self.bill_tree.insert(
            "", tk.END,
            values=(
                len(self.bill_items),
                item.masala,
                item.form,
                f"{item.grams:.0f}g",
                f"₹{item.amount:.2f}"
            )
        )
        
        # Update total
        self.update_total()
        
        # Clear input fields
        self.clear_input()
    
    def delete_selected_item(self):
        """Delete selected item from bill"""
        selection = self.bill_tree.selection()
        if not selection:
            messagebox.showwarning("No Selection", "Please select an item to delete")
            return
        
        if messagebox.askyesno("Confirm Delete", "Delete selected item from bill?"):
            # Get the index of selected item
            for item_id in selection:
                item_index = self.bill_tree.index(item_id)
                # Remove from list
                if 0 <= item_index < len(self.bill_items):
                    del self.bill_items[item_index]
                # Remove from treeview
                self.bill_tree.delete(item_id)
            
            # Update item numbers
            self.renumber_items()
            
            # Update total
            self.update_total()
    
    def renumber_items(self):
        """Renumber all items in the treeview"""
        for i, item_id in enumerate(self.bill_tree.get_children(), 1):
            values = list(self.bill_tree.item(item_id, 'values'))
            values[0] = str(i)
            self.bill_tree.item(item_id, values=values)
    
    def update_total(self):
        """Update total amount display"""
        total = sum(item.amount for item in self.bill_items)
        self.total_label.config(text=f"Total: ₹{total:.2f}")
    
    def clear_input(self):
        """Clear input fields"""
        self.grams_var.set("")
        self.amount_var.set("")
        self.grams_entry.focus()
    
    def clear_bill(self):
        """Clear entire bill"""
        if self.bill_items:
            if messagebox.askyesno("Confirm", "Clear all items from bill?"):
                self.bill_items.clear()
                self.bill_tree.delete(*self.bill_tree.get_children())
                self.update_total()
    
    def generate_bill(self):
        """Generate and display final bill"""
        if not self.bill_items:
            messagebox.showwarning("Empty Bill", "No items in the bill")
            return
        
        # Create bill summary
        total = sum(item.amount for item in self.bill_items)
        summary = "=" * 40 + "\n"
        summary += "RAWAT MASALA - BILL SUMMARY\n"
        summary += "=" * 40 + "\n\n"
        
        for i, item in enumerate(self.bill_items, 1):
            summary += f"{i}. {item.masala} ({item.form})\n"
            summary += f"   {item.grams:.0f}g @ ₹{item.rate_per_kg}/kg\n"
            summary += f"   Amount: ₹{item.amount:.2f}\n\n"
        
        summary += "=" * 40 + "\n"
        summary += f"TOTAL: ₹{total:.2f}\n"
        summary += "=" * 40 + "\n\n"
        summary += "Thank you for your purchase! 🛍️"
        
        # Show bill in new window
        bill_window = tk.Toplevel(self.root)
        bill_window.title("Bill Receipt")
        bill_window.geometry("400x500")
        
        text_widget = tk.Text(bill_window, wrap=tk.WORD, font=("Courier", 10))
        text_widget.insert(1.0, summary)
        text_widget.config(state=tk.DISABLED)
        
        scrollbar = ttk.Scrollbar(bill_window, command=text_widget.yview)
        text_widget.configure(yscrollcommand=scrollbar.set)
        
        text_widget.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, padx=10, pady=10)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        
        # Print button
        ttk.Button(
            bill_window,
            text="🖨️ Print Bill",
            command=lambda: self.print_bill(summary, bill_window)
        ).pack(pady=10)
    
    def print_bill(self, bill_text, window):
        """Print bill (simulated - saves to file)"""
        try:
            filename = f"masala_bill_{len(self.bill_items)}_items.txt"
            with open(filename, 'w') as f:
                f.write(bill_text)
            
            messagebox.showinfo("Bill Saved", f"Bill saved to {filename}")
            window.destroy()
            self.clear_bill()
        except Exception as e:
            messagebox.showerror("Error", f"Could not save bill: {e}")

# ===== MAIN APPLICATION =====
def main():
    root = tk.Tk()
    app = MasalaBillingApp(root)
    
    # Center window on screen
    root.update_idletasks()
    width = root.winfo_width()
    height = root.winfo_height()
    x = (root.winfo_screenwidth() // 2) - (width // 2)
    y = (root.winfo_screenheight() // 2) - (height // 2)
    root.geometry(f'{width}x{height}+{x}+{y}')
    
    root.mainloop()

if __name__ == "__main__":
    main()