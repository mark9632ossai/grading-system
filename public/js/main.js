// Main JavaScript file for the grading system

// Form validation helpers
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePassword(password) {
    return password.length >= 8;
}

// Show/hide password
document.addEventListener('DOMContentLoaded', function() {
    // Add show/hide password toggle if needed
    const passwordToggles = document.querySelectorAll('.password-toggle');
    passwordToggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            const input = this.previousElementSibling;
            const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
            input.setAttribute('type', type);
            this.classList.toggle('bi-eye');
            this.classList.toggle('bi-eye-slash');
        });
    });
    
    // Auto-calculate grade totals
    const gradeInputs = document.querySelectorAll('.grade-input');
    gradeInputs.forEach(input => {
        input.addEventListener('input', calculateTotal);
    });
    
    // Print grades functionality
    const printButtons = document.querySelectorAll('.print-grades');
    printButtons.forEach(button => {
        button.addEventListener('click', function() {
            window.print();
        });
    });
});

function calculateTotal() {
    // Implementation for calculating grade totals
    const quizInputs = document.querySelectorAll('[data-type="quiz"]');
    const assignmentInputs = document.querySelectorAll('[data-type="assignment"]');
    const projectInputs = document.querySelectorAll('[data-type="project"]');
    const midterm = parseFloat(document.getElementById('midterm').value) || 0;
    const final = parseFloat(document.getElementById('final').value) || 0;
    
    // Calculate averages
    const quizAvg = calculateAverage(quizInputs);
    const assignmentAvg = calculateAverage(assignmentInputs);
    const projectAvg = calculateAverage(projectInputs);
    
    // Calculate weighted total (20% each)
    const total = (quizAvg * 0.2) + (assignmentAvg * 0.2) + 
                  (projectAvg * 0.2) + (midterm * 0.2) + (final * 0.2);
    
    // Update preview
    const preview = document.getElementById('totalPreview');
    if (preview) {
        preview.textContent = `Estimated Total: ${total.toFixed(2)}`;
    }
}

function calculateAverage(inputs) {
    let sum = 0;
    let count = 0;
    
    inputs.forEach(input => {
        const value = parseFloat(input.value);
        if (!isNaN(value)) {
            sum += value;
            count++;
        }
    });
    
    return count > 0 ? sum / count : 0;
}

// Export grades to CSV
function exportToCSV() {
    const table = document.querySelector('table');
    const rows = table.querySelectorAll('tr');
    let csv = [];
    
    rows.forEach(row => {
        const rowData = [];
        const cells = row.querySelectorAll('td, th');
        
        cells.forEach(cell => {
            rowData.push(`"${cell.textContent.trim()}"`);
        });
        
        csv.push(rowData.join(','));
    });
    
    const csvContent = csv.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    
    a.href = url;
    a.download = 'grades_export.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

// Search functionality for grades table
function searchGrades() {
    const input = document.getElementById('searchInput');
    const filter = input.value.toUpperCase();
    const table = document.querySelector('table');
    const tr = table.getElementsByTagName('tr');
    
    for (let i = 1; i < tr.length; i++) {
        const td = tr[i].getElementsByTagName('td');
        let found = false;
        
        for (let j = 0; j < td.length; j++) {
            if (td[j]) {
                const txtValue = td[j].textContent || td[j].innerText;
                if (txtValue.toUpperCase().indexOf(filter) > -1) {
                    found = true;
                    break;
                }
            }
        }
        
        tr[i].style.display = found ? '' : 'none';
    }
}