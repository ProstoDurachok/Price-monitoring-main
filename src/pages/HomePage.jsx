import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useClickAway } from "react-use";
import { Search } from "lucide-react";
import Header from "../components/Header";
import RetailerCard from "../components/RetailerCard";
import { getCities, getSources, getCategories } from "../api/api";
import LogoImg from "../assets/logoImg.svg";
import LogoImgWhite from "../assets/logoImgWhite.svg";
import Logo from "../assets/logo.svg";
import LogoWhite from "../assets/logoWhite.svg";
import { useTheme } from "../contexts/ThemeContext";
import { SearchBar } from "../components/SearchBar.tsx";
import { useSearch } from "../contexts/SearchContext";

const sanitizeText = (text) => {
    if (!text) return "";
    return text
        .replace(/&nbsp;|\u00A0|\s+/g, " ")
        .replace(/\.+/g, "")
        .trim();
};

const buildCategoryTree = (flatList, parentId = null) => {
    return flatList
        .filter((cat) => (cat.pid || null) === parentId)
        .map((cat) => ({
            id: cat.id,
            name: sanitizeText(cat.children_titles || cat.name),
            hasChildren: cat.has_children === true,
            children: buildCategoryTree(flatList, cat.id),
        }));
};

const CategoryTree = ({ categories, onSelect }) => {
    const [openIds, setOpenIds] = useState([]);

    const toggleOpen = (id) => {
        setOpenIds((prev) =>
            prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
        );
    };

    return (
        <ul className="pl-2 text-sm space-y-1">
            {categories.map((cat) => (
                <li key={cat.id}>
                    <div
                        onClick={() =>
                            cat.hasChildren ? toggleOpen(cat.id) : onSelect(cat)
                        }
                        className="cursor-pointer flex items-center space-x-1 hover:underline text-gray-800 dark:text-gray-100"
                    >
                        {cat.hasChildren && (
                            <span className="text-xs">
                                {openIds.includes(cat.id) ? "▼" : "▶"}
                            </span>
                        )}
                        <span>{cat.name}</span>
                    </div>
                    {cat.hasChildren &&
                        openIds.includes(cat.id) &&
                        cat.children.length > 0 && (
                            <CategoryTree
                                categories={cat.children}
                                onSelect={onSelect}
                            />
                        )}
                </li>
            ))}
        </ul>
    );
};

const HomePage = () => {
    const { isDark } = useTheme();
    const [selectedCity, setSelectedCity] = useState(null);
    const [selectedRetailer, setSelectedRetailer] = useState(localStorage.getItem("selected_retailer") || null);
    const [cities, setCities] = useState([]);
    const [retailers, setRetailers] = useState([]);
    const [categoryOptions, setCategoryOptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [isCityOpen, setIsCityOpen] = useState(false);
    const [isSearch, setIsSearch] = useState(false);

    const navigate = useNavigate();
    const categoryRef = useRef(null);
    const cityRef = useRef(null);
    const { setSearchResults } = useSearch();

    useClickAway(categoryRef, () => {
        setIsCategoryOpen(false);
    });

    useClickAway(cityRef, () => {
        setIsCityOpen(false);
    });

    useEffect(() => {
        if (isCityOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "auto";
        }
        return () => {
            document.body.style.overflow = "auto";
        };
    }, [isCityOpen]);

    const fetchRetailersByCity = async (cityId) => {
        try {
            setLoading(true);
            const response = await getSources(cityId);
            const mappedRetailers = response.data.data.items.map((item) => ({
                id: item.id,
                name: item.name,
                image: item.image,
                totalSku: item.sum,
                deviation: item.sum_delta
                    ? parseFloat(item.sum_delta).toFixed(1)
                    : 0,
                dynamic: item.last_delta
                    ? parseFloat(item.last_delta).toFixed(1)
                    : "-",
                productsLink: item.products_link,
            }));

            setRetailers(mappedRetailers);

            // Select the first retailer by default if none is selected
            if (mappedRetailers.length > 0 && !selectedRetailer) {
                const defaultRetailer = mappedRetailers[0];
                if (!selectedRetailer) {
                    setSelectedRetailer(defaultRetailer.id);
                }
                saveToLocalStore(cityId, defaultRetailer.id);
                localStorage.setItem("retailerName", defaultRetailer.name);
                await fetchCategories(cityId, defaultRetailer.id);
            } else if (mappedRetailers.length > 0) {
                await fetchCategories(cityId, selectedRetailer);
            }
        } catch (error) {
            console.error("Error fetching retailers:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async (cityId, sourceId) => {
        try {
            const response = await getCategories(cityId, sourceId);
            const rawData = response.data?.data?.items;

            if (!rawData) {
                setCategoryOptions([]);
                return;
            }

            const allValues = Object.values(rawData);
            const tree = buildCategoryTree(allValues);
            setCategoryOptions(tree);
        } catch (error) {
            console.error("Error fetching categories:", error);
        }
    };

    const saveToLocalStore = (selectedCity, selectedRetailer) => {
        try {
            const userData = JSON.parse(localStorage.getItem("user_data")) || {
                selected_city: null,
                selected_retailer: null,
                selected_category: null,
            };
            localStorage.setItem(
                "user_data",
                JSON.stringify({
                    ...userData,
                    selected_city: selectedCity,
                    selected_retailer: selectedRetailer,
                })
            );
        } catch (error) {
            console.error("Error saving to localStorage:", error);
        }
    };

    const setSelectedCityTest = (city) => {
        setSelectedCity(city.id);
        setIsCityOpen(false);
        saveToLocalStore(city.id, selectedRetailer);
        fetchRetailersByCity(city.id);
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const citiesResponse = await getCities();
                const cityList = citiesResponse.data.data.items.map((city) => ({
                    id: city.id,
                    name: city.name,
                }));

                setCities(cityList);

                const userData =
                    JSON.parse(localStorage.getItem("user_data")) || {};
                const savedCityId = userData.selected_city;
                const savedRetailerId = userData.selected_retailer;
                const defaultCity =
                    cityList.find((city) => city.id === savedCityId) ||
                    cityList.find(
                        (city) => city.name.toLowerCase() === "москва"
                    ) ||
                    cityList[0];

                if (defaultCity) {
                    setSelectedCity(defaultCity.id);
                    // setSelectedRetailer(savedRetailerId || "");
                    saveToLocalStore(defaultCity.id, savedRetailerId);
                    await fetchRetailersByCity(defaultCity.id);
                } else {
                    console.error("No default city found");
                }

                // Reset search on home page load
                setSearchResults([]);
                const queryParams = new URLSearchParams(window.location.search);
                if (queryParams.has("search")) {
                    queryParams.delete("search");
                    navigate(`/?${queryParams.toString()}`, { replace: true });
                }
                setIsSearch(false);
            } catch (error) {
                console.error("Error loading initial data:", error);
                setLoading(false);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [setSearchResults, navigate]);

    useEffect(() => {
        if (selectedCity && selectedRetailer) {
            saveToLocalStore(selectedCity, selectedRetailer);
        }
    }, [selectedCity, selectedRetailer]);

    const handleRetailerClick = (retailer) => {
        try {
            setSelectedRetailer(retailer.id);
            localStorage.setItem("selected_retailer", retailer.id);
            saveToLocalStore(selectedCity, retailer.id);
            localStorage.setItem("retailerName", retailer.name);
            navigate(`/retailer/${retailer.id}_${retailer.name}`);
        } catch (error) {
            console.error("Error navigating to retailer:", error);
        }
    };

    useEffect(() => {
        setSelectedRetailer(localStorage.getItem("selected_retailer"));
    }, [])

    return (
        <div className="min-h-screen bg-[#F8F8F8] dark:bg-[#012F3A] transition-colors duration-200">
            <Header selectedRetailer={selectedRetailer} />

            <div className="mx-8 px-4 py-4 bg-white dark:bg-[#014252] rounded-[6px] mb-18">
                <div className="mb-8 flex justify-between items-center bg-white dark:bg-[#014252]">
                    <h1 className="text-3xl font-bold text-gray-900 dark:bg-[#014252] dark:text-white mb-2">
                        Рейтинг ритейлеров
                    </h1>

                    <div className="flex flex-wrap items-start gap-4 relative z-10 my-auto">
                        <SearchBar />
                        {!isSearch && (
                            <>
                                <div className="relative" ref={categoryRef}>
                                    <div className="relative inline-block">
                                        <button
                                            onClick={() =>
                                                setIsCategoryOpen(
                                                    (prev) => !prev
                                                )
                                            }
                                            className="pl-4 py-2 pr-10 border border-gray-300 h-[42px] dark:border-slate-600 rounded-lg bg-white dark:bg-[#014252] text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#014252] transition-colors"
                                        >
                                            Категории
                                        </button>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-gray-700 dark:text-gray-300">
                                            <svg
                                                className="fill-current h-4 w-4"
                                                xmlns="http://www.w3.org/2000/svg"
                                                viewBox="0 0 20 20"
                                            >
                                                <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                                            </svg>
                                        </div>
                                    </div>

                                    {isCategoryOpen && (
                                        <div className="absolute left-0 mt-2 w-auto min-w-[200px] max-h-[300px] overflow-y-auto bg-white dark:bg-[#014252] border border-gray-300 dark:border-slate-600 rounded-lg shadow-lg p-3 z-20">
                                            <h2 className="text-sm font-medium mb-2 text-gray-700 dark:text-white">
                                                Выберите категорию
                                            </h2>
                                            {categoryOptions.length > 0 ? (
                                                <CategoryTree
                                                    categories={categoryOptions}
                                                    onSelect={(category) => {
                                                        setIsCategoryOpen(
                                                            false
                                                        );
                                                        navigate(
                                                            `/retailer/${selectedRetailer}_${localStorage.getItem(
                                                                "retailerName"
                                                            )}/category/${
                                                                category.id
                                                            }`
                                                        );
                                                    }}
                                                />
                                            ) : (
                                                <p className="text-gray-500 dark:text-gray-400 text-sm">
                                                    Категории не найдены
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="relative" ref={cityRef}>
                                    <div className="relative inline-block">
                                        <button
                                            onClick={() =>
                                                setIsCityOpen((prev) => !prev)
                                            }
                                            className="pl-4 py-2 pr-10 border border-gray-300 h-[42px] dark:border-slate-600 rounded-lg bg-white dark:bg-[#014252] text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#014252] transition-colors"
                                        >
                                            {cities.find(
                                                (city) =>
                                                    city.id === selectedCity
                                            )?.name || "Выберите город"}
                                        </button>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-gray-700 dark:text-gray-300">
                                            <svg
                                                className="fill-current h-4 w-4"
                                                xmlns="http://www.w3.org/2000/svg"
                                                viewBox="0 0 20 20"
                                            >
                                                <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                                            </svg>
                                        </div>
                                    </div>

                                    {isCityOpen && (
                                        <div className="absolute left-0 mt-2 w-auto min-w-[200px] max-h-[300px] overflow-y-auto bg-white dark:bg-[#014252] border border-gray-300 dark:border-slate-600 rounded-lg shadow-lg p-3 z-20">
                                            <h2 className="text-sm font-medium mb-2 text-gray-700 dark:text-white">
                                                Выберите город
                                            </h2>
                                            {cities.length > 0 ? (
                                                <ul className="pl-2 text-sm space-y-1">
                                                    {cities.map((city) => (
                                                        <li
                                                            key={city.id}
                                                            onClick={() =>
                                                                setSelectedCityTest(
                                                                    city
                                                                )
                                                            }
                                                            className={`cursor-pointer hover:underline text-gray-800 dark:text-gray-100 ${
                                                                city.id ===
                                                                selectedCity
                                                                    ? "font-bold"
                                                                    : ""
                                                            }`}
                                                        >
                                                            {city.name}
                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <p className="text-gray-500 dark:text-gray-400 text-sm">
                                                    Города не найдены
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
                        Загрузка...
                    </div>
                ) : retailers.length === 0 ? (
                    <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
                        Ритейлеры не найдены
                    </div>
                ) : (
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-[10px]">
                        {retailers.map((retailer) => (
                            <RetailerCard
                                key={retailer.id}
                                retailer={retailer}
                                onClick={handleRetailerClick}
                                isSelected={retailer.id === selectedRetailer}
                            />
                        ))}
                    </div>
                )}
            </div>

            <footer className="py-8 mx-8 bg-[#F8F8F8] dark:bg-[#012F3A]">
                <div className="flex flex-col justify-between">
                    <div className="flex items-center space-x-2 pb-6">
                        <div className="w-[30px] h-[30px] flex items-center justify-center">
                            {isDark ? (
                                <img
                                    src={LogoImgWhite}
                                    alt="White logo image"
                                />
                            ) : (
                                <img src={LogoImg} alt="Default logo image" />
                            )}
                        </div>
                        <div className="flex flex-col">
                            {isDark ? (
                                <img
                                    src={LogoWhite}
                                    alt="Price monitoring logo"
                                />
                            ) : (
                                <img src={Logo} alt="Price monitoring logo" />
                            )}
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                Мониторинг цен
                            </span>
                        </div>
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 pb-2">
                        ООО «ДАТА КОМПАС»
                    </div>
                    <div className="flex space-x-6 text-sm text-gray-500 dark:text-gray-400">
                        <a
                            href="#"
                            className="hover:text-gray-900 dark:hover:text-white transition-colors"
                        >
                            Политика конфиденциальности
                        </a>
                        <a
                            href="#"
                            className="hover:text-gray-900 dark:hover:text-white transition-colors"
                        >
                            Соглашение
                        </a>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default HomePage;
