import React, { useState, useEffect } from 'react';
import idb from './idb';
import {
    Container, Typography, TextField, Button, Select, MenuItem, FormControl,
    InputLabel, Box, Alert, Paper, Grid, AppBar, Toolbar,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    BottomNavigation, BottomNavigationAction, IconButton, ToggleButton, ToggleButtonGroup,
    Card, CardContent, Avatar, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';


// --- Recharts ---
import {
    PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
    BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

// --- Icons ---
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DescriptionIcon from '@mui/icons-material/Description';
import RestoreIcon from '@mui/icons-material/Restore';
import AddBoxIcon from '@mui/icons-material/AddBox';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import SchoolIcon from '@mui/icons-material/School';
import FlightIcon from '@mui/icons-material/Flight';
import HomeIcon from '@mui/icons-material/Home';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import PieChartIcon from '@mui/icons-material/PieChart';
import BarChartIcon from '@mui/icons-material/BarChart';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';


const CustomTooltip = ({ active, payload, total, currency }) => {
    if (!active || !payload || !payload.length) return null;

    const point = payload[0].payload;     // your chart item
    const value = payload[0].value;       // numeric value in selected currency
    const percent = total > 0 ? (value / total) : 0;

    const symbol =
        currency === "ILS" ? "₪" :
            currency === "USD" ? "$" :
                currency === "EURO" ? "€" :
                    currency === "GBP" ? "£" : "";

    return (
        <Paper elevation={4} sx={{ p: 2, bgcolor: "rgba(255, 255, 255, 0.98)", border: "1px solid #eee", borderRadius: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1, color: point.color, display: "flex", alignItems: "center", gap: 1 }}>
                {point.name}
                <span style={{ color: "#666", fontSize: "0.9em" }}>({(percent * 100).toFixed(0)}%)</span>
            </Typography>

            <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                {symbol} {Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
        </Paper>
    );
};



function App() {
    const [rates, setRates] = useState(null);
    const [ratesUrl, setRatesUrl] = useState(
        localStorage.getItem("ratesUrl") || ""
    );
    const [openSettings, setOpenSettings] = useState(false);
    const [tempRatesUrl, setTempRatesUrl] = useState(ratesUrl);
    const [sum, setSum] = useState('');
    const [category, setCategory] = useState('FOOD');
    const [description, setDescription] = useState('');
    const [currency, setCurrency] = useState('USD');
    const [message, setMessage] = useState('');

    const [currentView, setCurrentView] = useState('add');
    const [reportYear, setReportYear] = useState(new Date().getFullYear());
    const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
    const [reportData, setReportData] = useState([]);
    const [chartData, setChartData] = useState([]);
    const [chartType, setChartType] = useState('pie');
    const [displayCurrency, setDisplayCurrency] = useState('USD');

    useEffect(() => {
        idb.openCostsDB("costsdb", 1).catch((error) => console.error(error));
    }, []);

    useEffect(() => {
        setTempRatesUrl(ratesUrl);
    }, [ratesUrl]);

    useEffect(() => {
        const url = ratesUrl || "/rates.json";

        fetch(url)
            .then((res) => {
                if (!res.ok) throw new Error("Failed to fetch rates");
                return res.json();
            })
            .then((data) => {
                setRates(data);
                idb.setExchangeRates(data);
            })
            .catch((err) => {
                console.error("Rates fetch error:", err);
                alert("Failed to load exchange rates");
            });
    }, [ratesUrl]);

    useEffect(() => {
        if (reportData && reportData.length > 0) {
            calculateChartData(reportData);
        }
    }, [displayCurrency]);

    if (!rates) {
        return <div>Loading exchange rates...</div>;
    }

    const convert = (amount, from, to) => {
        const a = Number(amount);
        if (!Number.isFinite(a)) return 0;
        if (!rates?.[from] || !rates?.[to]) return 0;
        // rates meaning: 1 USD = rates[currency]
        // Convert: from -> USD -> to
        const usd = a / rates[from];
        return usd * rates[to];
    };

    const categoriesConfig = {
        FOOD: { label: 'Food & Dining', color: '#FFBB28', icon: <RestaurantIcon sx={{ mr: 1, color: '#FFBB28' }} /> },
        HEALTH: { label: 'Health & Fitness', color: '#FF8042', icon: <HealthAndSafetyIcon sx={{ mr: 1, color: '#FF8042' }} /> },
        EDUCATION: { label: 'Education', color: '#0088FE', icon: <SchoolIcon sx={{ mr: 1, color: '#0088FE' }} /> },
        TRAVEL: { label: 'Travel', color: '#00C49F', icon: <FlightIcon sx={{ mr: 1, color: '#00C49F' }} /> },
        HOUSING: { label: 'Housing', color: '#8884d8', icon: <HomeIcon sx={{ mr: 1, color: '#8884d8' }} /> },
        OTHER: { label: 'Other', color: '#999999', icon: <HelpOutlineIcon sx={{ mr: 1, color: '#999999' }} /> }
    };

    const handleSaveRatesUrl = () => {
        const cleaned = (tempRatesUrl || "").trim();
        localStorage.setItem("ratesUrl", cleaned);
        setRatesUrl(cleaned);        // triggers re-fetch because your fetch useEffect depends on ratesUrl
        setOpenSettings(false);
    };

    const handleAddCost = async () => {
        if (!sum || !description) {
            setMessage("Please fill in all fields ✍️");
            return;
        }
        const newCost = { sum, currency, category, description };
        try {
            await idb.addCost(newCost);
            setMessage("Expense saved successfully! 🎉");
            setSum('');
            setDescription('');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error(error);
            setMessage("Failed to add cost.");
        }
    };

    const handleShowReport = async () => {
        try {
            const report = await idb.getReport(
                reportYear,
                reportMonth,
                displayCurrency
            );
            setReportData(report.costs);
            calculateChartData(report.costs);
            if (report.costs.length === 0) {
                setMessage("No expenses found for this period 📉");
            }
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error(error);
        }
    };


    const calculateChartData = (items) => {
        const groupedData = {};
        items.forEach((item) => {
            if (!groupedData[item.category]) groupedData[item.category] = 0;
            const converted = convert(item.sum, item.currency, displayCurrency);
            groupedData[item.category] += converted;
        });

        setChartData(
            Object.keys(groupedData).map((catKey) => ({
                name: categoriesConfig[catKey].label,
                value: groupedData[catKey],
                color: categoriesConfig[catKey].color,
                rawKey: catKey,
            }))
        );
    };


    const handleDeleteCost = async (id) => {
        if (window.confirm("Delete this expense permanently?")) {
            try {
                await idb.deleteCost(id);
                setMessage("Item deleted 🗑️");
                handleShowReport();
            } catch (error) { console.error(error); }
        }
    };

    const getCurrencyIcon = (curr) => {
        const style = { fontSize: '18px', fontWeight: 'bold', marginRight: '4px', color: '#555' };
        switch (curr) {
            case 'ILS': return <span style={style}>₪</span>;
            case 'USD': return <span style={style}>$</span>;
            case 'EURO': return <span style={style}>€</span>;
            case 'GBP': return <span style={style}>£</span>;
            default: return <span style={style}>$</span>;
        }
    };

    const totalChartSum = chartData.reduce((acc, curr) => acc + curr.value, 0);
    const displayedTotal = totalChartSum;

    return (
        <Box sx={{
            flexGrow: 1,
            background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
            minHeight: '100vh',
            pb: 10,
            backgroundAttachment: 'fixed'
        }}>

            <AppBar position="static" elevation={4} sx={{
                background: 'linear-gradient(90deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
                color: '#ffffff',
                borderBottom: '1px solid rgba(255,255,255,0.1)'
            }}>
                <Toolbar>
                    <Typography variant="h6" component="div" sx={{
                        flexGrow: 1, fontWeight: 'bold', letterSpacing: 1.2,
                        display: 'flex', alignItems: 'center', gap: 1.5
                    }}>
                        <Avatar sx={{ bgcolor: 'transparent', border: '2px solid white', width: 32, height: 32 }}>
                            <AccountBalanceWalletIcon sx={{ fontSize: 20 }} />
                        </Avatar>
                        Cost Management
                    </Typography>
                    <Button color="inherit" onClick={() => setOpenSettings(true)} sx={{ fontWeight: 'bold' }}>
                        Settings
                    </Button>
                </Toolbar>
            </AppBar>
            <Dialog open={openSettings} onClose={() => setOpenSettings(false)} fullWidth maxWidth="sm">
                <DialogTitle>Exchange Rates Settings</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }} color="text.secondary">
                        Enter a URL that returns JSON like: {"{ \"USD\": 1, \"ILS\": 3.4, \"GBP\": 0.6, \"EURO\": 0.7 }"}.
                        Leave empty to use the default (/rates.json).
                    </Typography>

                    <TextField
                        label="Rates URL"
                        fullWidth
                        value={tempRatesUrl}
                        onChange={(e) => setTempRatesUrl(e.target.value)}
                        placeholder="Leave empty to use default"
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenSettings(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSaveRatesUrl}>Save</Button>
                </DialogActions>
            </Dialog>

            <Container maxWidth="sm" sx={{ mt: 4, position: 'relative', zIndex: 1 }}>

                {/* --- ADD EXPENSE --- */}
                {currentView === 'add' && (
                    <Paper elevation={3} sx={{ p: 4, borderRadius: 3, backdropFilter: 'blur(10px)', bgcolor: 'rgba(255,255,255,0.95)' }}>
                        <Typography variant="h5" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, fontWeight: 'bold', color: '#2c3e50' }}>
                            <AddCircleOutlineIcon color="primary" sx={{ fontSize: 30 }} /> Track New Expense
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 4, color: 'text.secondary' }}>
                            Enter your expense details below to keep track of your spending.
                        </Typography>

                        <Box component="form" noValidate autoComplete="off">
                            <Grid container spacing={3}>
                                <Grid item xs={8}>
                                    <TextField
                                        label="Amount" placeholder="0.00" type="number" value={sum} onChange={(e) => setSum(e.target.value)} fullWidth
                                        InputProps={{ startAdornment: getCurrencyIcon(currency) }} variant="outlined"
                                    />
                                </Grid>
                                <Grid item xs={4}>
                                    <FormControl fullWidth>
                                        <InputLabel>Currency</InputLabel>
                                        <Select value={currency} label="Currency" onChange={(e) => setCurrency(e.target.value)}>
                                            <MenuItem value="ILS">ILS (₪)</MenuItem>
                                            <MenuItem value="USD">USD ($)</MenuItem>
                                            <MenuItem value="EURO">EUR (€)</MenuItem>
                                            <MenuItem value="GBP">GBP (£)</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={12}>
                                    <FormControl fullWidth>
                                        <InputLabel>Category</InputLabel>
                                        <Select value={category} label="Category" onChange={(e) => setCategory(e.target.value)}
                                                renderValue={(selected) => (
                                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                                        {categoriesConfig[selected]?.icon} {categoriesConfig[selected]?.label}
                                                    </Box>
                                                )}
                                        >
                                            {Object.keys(categoriesConfig).map((key) => (
                                                <MenuItem key={key} value={key}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>{categoriesConfig[key].icon} {categoriesConfig[key].label}</Box>
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField
                                        label="What was this for?" placeholder="e.g., Dinner with friends..."
                                        value={description} onChange={(e) => setDescription(e.target.value)}
                                        fullWidth multiline rows={3}
                                        InputProps={{ startAdornment: <DescriptionIcon color="action" sx={{ mr: 1, mt: 1.5, alignSelf: 'flex-start' }} /> }}
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <Button variant="contained" onClick={handleAddCost} fullWidth size="large"
                                            sx={{ mt: 1, height: 55, fontWeight: 'bold', fontSize: '1.1rem', borderRadius: 2,
                                                background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)', boxShadow: '0 3px 5px 2px rgba(33, 203, 243, .3)' }}>
                                        Save Expense
                                    </Button>
                                </Grid>
                            </Grid>
                        </Box>
                    </Paper>
                )}

                {/* --- REPORTS --- */}
                {currentView === 'report' && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <Paper elevation={3} sx={{ p: 4, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.95)' }}>
                            <Typography variant="h5" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold', color: '#2c3e50' }}>
                                <RestoreIcon color="primary" sx={{ fontSize: 30 }}/> Monthly Report
                            </Typography>

                            <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                                <TextField label="Year" type="number" value={reportYear} onChange={(e) => setReportYear(e.target.value)} fullWidth />
                                <FormControl fullWidth>
                                    <InputLabel>Month</InputLabel>
                                    <Select value={reportMonth} label="Month" onChange={(e) => setReportMonth(e.target.value)}>
                                        {/* האופציה החדשה: כל השנה */}
                                        <MenuItem value={0} sx={{ fontWeight: 'bold', color: 'primary.main' }}>All Year</MenuItem>
                                        {[...Array(12)].map((_, i) => <MenuItem key={i+1} value={i+1}>{i+1}</MenuItem>)}
                                    </Select>
                                </FormControl>
                                <Button variant="contained" onClick={handleShowReport} sx={{ fontWeight: 'bold', minWidth: '100px', background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)' }}>Show</Button>
                            </Box>

                            {/* Total Summary Card (Updated with Currency Selector) */}
                            {chartData.length > 0 && (
                                <Card sx={{ mb: 3, background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)', border: '1px solid #bbdefb', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                                    <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 3 }}>
                                        <Box>
                                            <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 'bold', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: 1 }}>Total Spent</Typography>
                                            {/* הצגת הטווח שנבחר */}
                                            <Typography variant="body2" color="text.secondary">
                                                {reportMonth === 0 ? `All Year ${reportYear}` : `${new Date(0, reportMonth - 1).toLocaleString('default', { month: 'long' })} ${reportYear}`}
                                            </Typography>
                                        </Box>

                                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                                            {/* סכום טוטאל דינמי */}
                                            <Typography variant="h3" color="#1565c0" fontWeight="800" sx={{ textShadow: '0px 2px 4px rgba(0,0,0,0.1)' }}>
                                                {getCurrencyIcon(displayCurrency)} {displayedTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </Typography>

                                            {/* סלקטור לבחירת מטבע התצוגה */}
                                            <Select
                                                value={displayCurrency}
                                                onChange={(e) => setDisplayCurrency(e.target.value)}
                                                variant="standard"
                                                disableUnderline
                                                sx={{ fontSize: '0.85rem', color: '#1565c0', fontWeight: 'bold', '& .MuiSelect-icon': { color: '#1565c0' } }}
                                            >
                                                <MenuItem value="ILS">ILS (₪)</MenuItem>
                                                <MenuItem value="USD">USD ($)</MenuItem>
                                                <MenuItem value="EURO">EUR (€)</MenuItem>
                                                <MenuItem value="GBP">GBP (£)</MenuItem>
                                            </Select>
                                        </Box>
                                    </CardContent>
                                </Card>
                            )}

                            {chartData.length > 0 && (
                                <Box sx={{ width: '100%', mb: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                    <ToggleButtonGroup value={chartType} exclusive onChange={(e, newType) => { if (newType) setChartType(newType) }} sx={{ mb: 2, bgcolor: 'white' }} size="small">
                                        <ToggleButton value="pie"><PieChartIcon sx={{ mr: 1 }}/> Distribution</ToggleButton>
                                        <ToggleButton value="bar"><BarChartIcon sx={{ mr: 1 }}/> Comparison</ToggleButton>
                                    </ToggleButtonGroup>

                                    <Box sx={{ height: 300, width: '100%' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            {chartType === 'pie' ? (
                                                <PieChart>
                                                    <Pie data={chartData} cx="50%" cy="50%" labelLine={false} label={({ percent }) => `${(percent * 100).toFixed(0)}%`} outerRadius={90} fill="#8884d8" dataKey="value">
                                                        {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                                    </Pie>
                                                    <Tooltip content={<CustomTooltip total={totalChartSum} currency={displayCurrency} />} />
                                                    <Legend />
                                                </PieChart>
                                            ) : (
                                                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                                    <CartesianGrid strokeDasharray="3 3" />
                                                    <XAxis dataKey="name" fontSize={12} tick={{fill: '#666'}} />
                                                    <YAxis fontSize={12} tick={{fill: '#666'}} />
                                                    <Tooltip content={<CustomTooltip total={totalChartSum} currency={displayCurrency} />} />
                                                    <Bar dataKey="value">
                                                        {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                                    </Bar>
                                                </BarChart>
                                            )}
                                        </ResponsiveContainer>
                                    </Box>
                                </Box>
                            )}

                            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                                <Table>
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: '#f1f5f9' }}>
                                            <TableCell sx={{ fontWeight: 'bold', color: '#475569' }}>Date</TableCell>
                                            <TableCell sx={{ fontWeight: 'bold', color: '#475569' }}>Category</TableCell>
                                            <TableCell sx={{ fontWeight: 'bold', color: '#475569' }}>Details</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 'bold', color: '#475569' }}>Amount</TableCell>
                                            <TableCell align="center" sx={{ fontWeight: 'bold', color: '#475569' }}>Action</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {reportData.map((row, index) => (
                                            <TableRow key={index} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                                                <TableCell sx={{ color: '#555' }}>{new Date(row.date).toLocaleDateString()}</TableCell>
                                                <TableCell>
                                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>{categoriesConfig[row.category]?.icon}<Typography variant="body2" fontWeight="500">{categoriesConfig[row.category]?.label}</Typography></Box>
                                                </TableCell>
                                                <TableCell sx={{ color: '#555' }}>{row.description}</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 'bold', color: '#2c3e50' }}>{getCurrencyIcon(row.currency)} {row.sum}</TableCell>
                                                <TableCell align="center">
                                                    <IconButton aria-label="delete" size="small" onClick={() => handleDeleteCost(row.id)} sx={{ color: '#e74c3c', bgcolor: 'rgba(231, 76, 60, 0.1)', '&:hover': { bgcolor: 'rgba(231, 76, 60, 0.2)' } }}>
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {reportData.length === 0 && <TableRow><TableCell colSpan={5} align="center" sx={{ py: 5, color: '#999', fontStyle: 'italic' }}>No expenses found.</TableCell></TableRow>}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </Box>
                )}

                {message && <Alert severity={message.includes("success") || message.includes("deleted") ? "success" : "info"} sx={{ mt: 3, borderRadius: 2, boxShadow: 1, fontWeight: '500' }}>{message}</Alert>}
            </Container>

            <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 100, borderTop: '1px solid #eee' }} elevation={10}>
                <BottomNavigation showLabels value={currentView} onChange={(event, newValue) => { setCurrentView(newValue); setMessage(''); }} sx={{ height: 70, bgcolor: 'rgba(255,255,255,0.98)' }}>
                    <BottomNavigationAction label="Track Expense" value="add" icon={<AddBoxIcon sx={{ fontSize: 28 }} />} sx={{ '&.Mui-selected': { color: '#1976d2' } }} />
                    <BottomNavigationAction label="Reports & Analysis" value="report" icon={<RestoreIcon sx={{ fontSize: 28 }} />} sx={{ '&.Mui-selected': { color: '#1976d2' } }} />
                </BottomNavigation>
            </Paper>
        </Box>
    );
}

export default App;